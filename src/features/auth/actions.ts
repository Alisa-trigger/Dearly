"use server";

import { redirect } from "next/navigation";
import type { z } from "zod";
import { attemptAllowed } from "@/features/account/limits";
import { requireUser } from "@/lib/auth/require-user";
import { isEmailConfirmationDisabled, isSignupAllowed } from "@/lib/auth/signup-policy";
import { allowUnconfirmedSignups, googleAuthEnabled, passwordResetEnabled, siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage } from "./errors";
import { loginSchema, registerSchema, resetRequestSchema, updatePasswordSchema } from "./schemas";

export type AuthState = { error?: string; message?: string };

function parse<T extends z.ZodType>(schema: T, formData: FormData) {
  const result = schema.safeParse(Object.fromEntries(formData));
  return result.success
    ? { data: result.data as z.infer<T> }
    : { error: result.error.issues[0]?.message ?? "Check the form and try again." };
}

export async function signIn(_state: AuthState, formData: FormData): Promise<AuthState> {
  const input = parse(loginSchema, formData);
  if (!input.data) return { error: input.error };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) return { error: authErrorMessage(error.code) };
  redirect("/dashboard");
}

export async function signUp(_state: AuthState, formData: FormData): Promise<AuthState> {
  const input = parse(registerSchema, formData);
  if (!input.data) return { error: input.error };

  if (!isSignupAllowed(await isEmailConfirmationDisabled(), allowUnconfirmedSignups)) {
    return { error: "Sign-up is not available right now." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: input.data.email,
    password: input.data.password,
    options: {
      data: { display_name: input.data.displayName },
      emailRedirectTo: `${siteUrl()}/auth/callback`,
    },
  });
  if (error) return { error: authErrorMessage(error.code) };
  // A session here means email confirmation is switched off (demo setting).
  if (data.session) {
    // If the name is taken, the app asks for another one on the next page.
    await supabase.rpc("set_username", { p_username: input.data.username });
    redirect("/dashboard");
  }

  // With confirmation on, Supabase does not reveal whether the address is registered.
  return { message: "Check your email for a link to confirm your account." };
}

export async function requestPasswordReset(_state: AuthState, formData: FormData): Promise<AuthState> {
  if (!passwordResetEnabled) return { error: "Password reset is not available yet." };
  const input = parse(resetRequestSchema, formData);
  if (!input.data) return { error: input.error };

  // Three requests an hour per address. Over the limit we answer the same way as success,
  // so the page never reveals whether an address has an account.
  if (!attemptAllowed(`reset:${input.data.email.toLowerCase()}`, 3, 3_600_000)) {
    return { message: "If that address has an account, a reset link is on its way." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(input.data.email, {
    redirectTo: `${siteUrl()}/auth/callback?next=/account/update-password`,
  });
  if (error) return { error: authErrorMessage(error.code) };
  return { message: "If that address has an account, a reset link is on its way." };
}

export async function updatePassword(_state: AuthState, formData: FormData): Promise<AuthState> {
  const { supabase } = await requireUser();
  const input = parse(updatePasswordSchema, formData);
  if (!input.data) return { error: input.error };

  const { error } = await supabase.auth.updateUser({ password: input.data.password });
  if (error) return { error: authErrorMessage(error.code) };
  await supabase.auth.signOut({ scope: "others" });
  redirect("/dashboard");
}

export async function signInWithGoogle(): Promise<void> {
  if (!googleAuthEnabled) redirect("/login");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${siteUrl()}/auth/callback` },
  });
  if (error || !data.url) redirect("/auth/error");
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
