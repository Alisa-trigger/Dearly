import "server-only";
import { requireUser } from "@/lib/auth/require-user";

export type Photo = { id: string; caption: string; url: string };
const MISSING = new Set(["PGRST205", "42P01", "PGRST202"]);

/** The person's own photos for one entry. Links are signed for ten minutes and only work for the owner. */
export async function listDiaryPhotos(entryId: string): Promise<{ ready: boolean; photos: Photo[] }> {
  const { supabase } = await requireUser();
  const rows = await supabase.from("diary_media").select("id, storage_path, caption").eq("entry_id", entryId).order("created_at");
  if (rows.error) {
    if (rows.error.code && MISSING.has(rows.error.code)) return { ready: false, photos: [] };
    throw new Error("Could not load photos.");
  }
  if (!rows.data.length) return { ready: true, photos: [] };
  const signed = await supabase.storage.from("diary-media").createSignedUrls(rows.data.map((r) => r.storage_path as string), 600);
  if (signed.error) throw new Error("Could not load photos.");
  const urls = new Map(signed.data.map((s) => [s.path, s.signedUrl]));
  return {
    ready: true,
    photos: rows.data.flatMap((r) => {
      const url = urls.get(r.storage_path as string);
      return url ? [{ id: r.id as string, caption: r.caption as string, url }] : [];
    }),
  };
}
