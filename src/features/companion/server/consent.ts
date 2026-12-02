import "server-only";
import { requireUser } from "@/lib/auth/require-user";

/** Raise this when what the companion does with data changes, so people are asked again. */
export const CONSENT_VERSION = 4; // 2: writing help sends unsaved text. 3: reads saved reminders. 4: also events

/**
 * Whether this person turned the companion on. Read fresh from the auth server,
 * not from the session token. It is the person's own choice, stored on their own
 * account; access to diary rows is still enforced by Row Level Security.
 */
export async function companionStatus() {
  const { supabase, userId } = await requireUser();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Could not check your companion settings.");
  const consent = data.user.user_metadata?.companion_consent as { version?: number } | null | undefined;
  return { supabase, userId, enabled: consent?.version === CONSENT_VERSION };
}
