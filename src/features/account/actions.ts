"use server";

import { createClient as createPlainClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { supabaseEnv } from "@/lib/env";
import { attemptAllowed } from "./limits";
import { deleteAccountSchema, type Preview } from "./schemas";

/** What the person had chosen, handed back after a mistake so the form does not empty itself. */
export type DeleteState = { error?: string; choice?: string; confirm?: string };

/** What deleting this account would do, for the confirmation page. */
export async function accountPreview(): Promise<Preview | null> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("account_deletion_preview");
  if (error || !data) return null;
  return data as Preview;
}

/**
 * Deletes the signed-in person's account. It asks for the password again, in a separate
 * client so the current session is not touched, then hands over to one database function
 * that does everything or nothing.
 */
export async function deleteAccount(_state: DeleteState, formData: FormData): Promise<DeleteState> {
  const { supabase, userId, email } = await requireUser();
  const kept = { choice: String(formData.get("choice") ?? ""), confirm: String(formData.get("confirm") ?? "") };
  const parsed = deleteAccountSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ...kept, error: parsed.error.issues[0]?.message ?? "Check the form." };
  if (!attemptAllowed(`delete:${userId}`, 5, 3_600_000)) return { ...kept, error: "Too many attempts. Please wait a while and try again." };

  const { url, publishableKey } = supabaseEnv();
  const checker = createPlainClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const proof = await checker.auth.signInWithPassword({ email, password: parsed.data.password });
  if (proof.error || proof.data.user?.id !== userId) return { ...kept, error: "That password is not right." };

  const { data, error } = await supabase.rpc("delete_my_account", { p_choice: parsed.data.choice });
  if (error || data !== "ok") return { ...kept, error: "Your account could not be deleted, and nothing was changed. Please try again." };

  // The account and its sessions are gone; this clears the cookies on this device.
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  redirect("/goodbye");
}
