import { timingSafeEqual } from "node:crypto";
import { deleteQueuedMedia } from "@/features/book/server/media-cleanup";
import { createAdminClient } from "@/lib/supabase/admin";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Removes files whose records are gone. Called by the host's daily schedule with a shared secret. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!secret || !same(given, secret)) return new Response("Unauthorized", { status: 401 });
  try {
    return Response.json({ removed: await deleteQueuedMedia(createAdminClient(), 500) });
  } catch {
    return Response.json({ error: "cleanup_failed" }, { status: 500 });
  }
}
