/**
 * Deletes queued files from Storage with the secret key (server only). The queue is
 * filled by database triggers, so paths never come from a user.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export async function deleteQueuedMedia(admin: SupabaseClient, limit = 100): Promise<number> {
  const queued = await admin.from("media_deletions").select("path").is("deleted_at", null).limit(limit);
  if (queued.error) throw new Error("cleanup_unavailable");
  const paths = queued.data.map((row) => row.path as string);
  if (!paths.length) return 0;
  const removed = await admin.storage.from("book-media").remove(paths);
  if (removed.error) throw new Error("cleanup_failed");
  const marked = await admin.from("media_deletions").update({ deleted_at: new Date().toISOString() }).in("path", paths);
  if (marked.error) throw new Error("cleanup_failed");
  return paths.length;
}
