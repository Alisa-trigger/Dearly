"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { letterMessage, letterSchema } from "./schemas";

export type LetterState = { error?: string; saved?: boolean; id?: string };
export type RecipientCheck = { status: "ok" | "not_found" | "rate_limited" | "error"; username?: string; name?: string };
export type OpenedLetter = { subject: string; body: string; from: string | null; sentAt: string } | { error: string };

const refresh = () => {
  revalidatePath("/letters");
  revalidatePath("/dashboard");
};

/** Saves a draft, or saves and sends it. Sending needs the person's confirmation, checked here. */
export async function submitLetter(_state: LetterState, formData: FormData): Promise<LetterState> {
  const { supabase } = await requireUser();
  const parsed = letterSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the letter." };
  const input = parsed.data;
  if (input.intent === "send" && input.confirm !== "yes") return { error: "Confirm that you want to send this letter." };

  const saved = await supabase.rpc("save_letter", { p_id: input.id, p_to: input.to, p_subject: input.subject, p_body: input.body });
  const result = saved.error ? { status: "error", id: null } : (saved.data?.[0] as { status: string; id: string | null });
  if (result.status !== "ok" || !result.id) return { error: letterMessage(result.status) };

  if (input.intent === "send") {
    const sent = await supabase.rpc("send_letter", { p_id: result.id });
    const status: string = sent.error ? "error" : sent.data;
    if (status !== "ok") return { error: letterMessage(status), id: result.id };
    refresh();
    redirect("/letters?tab=sent&ok=sent");
  }
  refresh();
  // A first save moves to the page of the draft, so a reload keeps it.
  if (!input.id) redirect(`/letters/${result.id}?ok=saved`);
  return { saved: true, id: result.id };
}

/** Whether the person may write to this username. A stranger looks the same as no one. */
export async function checkRecipient(username: string): Promise<RecipientCheck> {
  const { supabase } = await requireUser();
  const name = z.string().trim().min(1).max(40).safeParse(username);
  if (!name.success) return { status: "not_found" };
  const { data, error } = await supabase.rpc("find_letter_recipient", { p_username: name.data });
  const row = data?.[0] as { status: string; username: string; display_name: string } | undefined;
  if (error || !row) return { status: "error" };
  if (row.status === "ok") return { status: "ok", username: row.username, name: row.display_name };
  return { status: row.status === "rate_limited" ? "rate_limited" : "not_found" };
}

export async function deleteLetter(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/letters?problem=not_found");
  const { data, error } = await supabase.rpc("delete_letter", { p_id: id.data });
  refresh();
  redirect(!error && data === "ok" ? "/letters?ok=deleted" : "/letters?problem=not_found");
}

export async function deleteReceivedLetter(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/letters?problem=not_found");
  const { data, error } = await supabase.rpc("delete_received_letter", { p_id: id.data });
  refresh();
  redirect(!error && data === "ok" ? "/letters?ok=deleted" : "/letters?problem=not_found");
}

/** Opening a letter marks it read and returns its words. Only the recipient can. */
export async function openLetter(id: string): Promise<OpenedLetter> {
  const { supabase } = await requireUser();
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return { error: "That letter is not available." };
  const { data, error } = await supabase.rpc("open_received_letter", { p_id: parsed.data });
  const row = data?.[0] as { subject: string; body_text: string; sender_username: string | null; sent_at: string } | undefined;
  if (error || !row) return { error: "That letter is not available." };
  refresh();
  return { subject: row.subject, body: row.body_text, from: row.sender_username, sentAt: row.sent_at };
}
