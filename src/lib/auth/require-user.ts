import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Checks the session once per request: the token's signature, and that the account it
 * names still exists. The second check is what ends a deleted or removed account's access
 * at once, instead of when its token expires.
 */
const verified = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) return null;
  const current = await supabase.auth.getUser();
  if (current.error || current.data.user?.id !== userId) return null;
  return { supabase, userId, email: typeof data.claims.email === "string" ? data.claims.email : "" };
});

/** Server-side gate for protected pages, actions and routes. RLS still applies underneath. */
export async function requireUser() {
  const session = await verified();
  if (!session) redirect("/login");
  return session;
}
