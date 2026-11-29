import { supabaseEnv } from "@/lib/env";

/** Fail closed: unknown settings count as not allowed. */
export function isSignupAllowed(confirmationDisabled: boolean | null, allowUnconfirmed: boolean) {
  if (confirmationDisabled === null) return false;
  return !confirmationDisabled || allowUnconfirmed;
}

/** Reads the project's public auth settings. `null` if they cannot be read. */
export async function isEmailConfirmationDisabled(): Promise<boolean | null> {
  const { url, publishableKey } = supabaseEnv();
  try {
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: publishableKey },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const settings: { mailer_autoconfirm?: unknown } = await response.json();
    return typeof settings.mailer_autoconfirm === "boolean" ? settings.mailer_autoconfirm : null;
  } catch {
    return null;
  }
}
