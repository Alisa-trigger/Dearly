/**
 * Deletes queued files from Storage with the secret key (server only). The queue is
 * filled by database triggers, so paths and buckets never come from a user.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKETS = new Set(["book-media", "diary-media"]);

export async function deleteQueuedMedia(admin: SupabaseClient, limit = 100): Promise<number> {
  const queued = await admin.from("media_deletions").select("path, bucket").is("deleted_at", null).limit(limit);
  if (queued.error) throw new Error("cleanup_unavailable");
  const byBucket = new Map<string, string[]>();
  for (const row of queued.data as { path: string; bucket: string }[]) {
    if (!BUCKETS.has(row.bucket)) continue;
    byBucket.set(row.bucket, [...(byBucket.get(row.bucket) ?? []), row.path]);
  }
  let done = 0;
  for (const [bucket, paths] of byBucket) {
    const removed = await admin.storage.from(bucket).remove(paths);
    if (removed.error) throw new Error("cleanup_failed");
    const marked = await admin.from("media_deletions").update({ deleted_at: new Date().toISOString() }).in("path", paths);
    if (marked.error) throw new Error("cleanup_failed");
    done += paths.length;
  }
  return done;
}
