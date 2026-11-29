function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}. See docs/ENVIRONMENT_SETUP.md.`);
  return value;
}

// NEXT_PUBLIC_ values must be referenced literally so Next.js can inline them.
export function supabaseEnv() {
  return {
    url: required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    publishableKey: required(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
  };
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export const googleAuthEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

// Off until reset email delivery is configured and tested.
export const passwordResetEnabled = process.env.NEXT_PUBLIC_PASSWORD_RESET_ENABLED === "true";

// Development and demo only: permits sign-up while Supabase "Confirm email" is off.
export const allowUnconfirmedSignups = process.env.ALLOW_UNCONFIRMED_SIGNUPS === "true";
