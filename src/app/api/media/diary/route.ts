import { IMAGE_TYPES, MAX_UPLOAD_BYTES, sniffImage } from "@/features/media/images";
import { attemptAllowed } from "@/features/account/limits";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (status: number, error: string) => Response.json({ error }, { status });

/**
 * Stores one photo for one of the signed-in person's own diary entries.
 * Order: who is asking, how big, what it really is, whether the database allows it
 * (ownership, limits), and only then Storage with the privileged client.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return fail(401, "Please sign in again.");
  if (!attemptAllowed(`upload:${user.id}`, 60, 3_600_000)) return fail(429, "Too many uploads. Please wait a while.");

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_UPLOAD_BYTES + 50_000) return fail(413, "That photo is too large.");

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "That upload could not be read.");
  }
  const entry = String(form.get("entry") ?? "");
  const caption = String(form.get("caption") ?? "").slice(0, 500);
  const file = form.get("file");
  if (!UUID.test(entry) || !(file instanceof File)) return fail(400, "That upload could not be read.");
  if (file.size < 1 || file.size > MAX_UPLOAD_BYTES) return fail(413, "That photo is too large. Photos can be up to 4 MB.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type || !IMAGE_TYPES.includes(type) || (file.type && file.type !== type)) return fail(415, "Only JPEG, PNG, WebP and GIF photos are allowed.");

  const reserved = await supabase.rpc("reserve_diary_media", { p_entry: entry, p_mime: type, p_size: bytes.length, p_caption: caption });
  const row = reserved.data?.[0] as { status: string; id: string | null; path: string | null } | undefined;
  if (reserved.error || !row) return fail(503, "Photos are not available right now.");
  if (row.status === "not_found") return fail(404, "That entry was not found.");
  if (row.status === "limit") return fail(409, "An entry can hold up to 10 photos.");
  if (row.status === "quota") return fail(413, "You have used your photo space.");
  if (row.status !== "ok" || !row.id || !row.path) return fail(400, "That photo cannot be added.");

  const undo = () => supabase.rpc("delete_diary_media", { p_id: row.id });
  try {
    const stored = await createAdminClient().storage.from("diary-media").upload(row.path, bytes, { contentType: type, upsert: false });
    if (stored.error) {
      await undo();
      return fail(502, "The photo could not be saved. Please try again.");
    }
  } catch {
    await undo();
    return fail(503, "Photos are not available right now.");
  }
  const confirmed = await supabase.rpc("confirm_diary_media", { p_id: row.id });
  if (confirmed.error || confirmed.data !== "ok") {
    await undo(); // the record's deletion queues the stored file for removal
    return fail(502, "The photo could not be saved. Please try again.");
  }
  return Response.json({ id: row.id });
}
