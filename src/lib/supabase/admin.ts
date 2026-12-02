import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/env";

/**
 * The privileged Supabase client, for the two jobs that cannot run as the signed-in person:
 * storing an uploaded file in Storage after the server has checked who may upload it, and
 * deleting queued files. It is never handed to a page, never used to read or write tables for
 * a person, and the key never reaches the browser. If the key is missing the caller gets a
 * generic failure, never a hint about the key.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("media_unavailable");
  return createClient(supabaseEnv().url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
