"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { cardMessage, cardSchema, shareSchema } from "./schemas";

export type CardState = { error?: string; saved?: boolean };

const refresh = () => revalidatePath("/understanding");

/** Saves a card. A card is always private until it is shared on purpose. */
export async function saveCard(_state: CardState, formData: FormData): Promise<CardState> {
  const { supabase } = await requireUser();
  const parsed = cardSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the card." };
  const { data, error } = await supabase.rpc("save_card", { p_id: parsed.data.id, p_kind: parsed.data.kind, p_prompt: parsed.data.prompt, p_answer: parsed.data.answer });
  const result = error ? { status: "error" } : (data?.[0] as { status: string });
  if (result.status !== "ok") return { error: cardMessage(result.status) };
  refresh();
  redirect("/understanding?ok=saved");
}

async function act(fn: string, args: Record<string, unknown>, done: string): Promise<never> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc(fn, args);
  const status: string = error ? "error" : data;
  refresh();
  redirect(status === "ok" ? `/understanding?ok=${done}` : `/understanding?problem=${encodeURIComponent(status)}`);
}

export async function deleteCard(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/understanding?problem=not_found");
  await act("delete_card", { p_id: id.data }, "deleted");
}

/** Shares one card with one person or one space. Nothing is shared any other way. */
export async function shareCard(formData: FormData): Promise<void> {
  const parsed = shareSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/understanding?problem=invalid");
  await act("share_card", { p_id: parsed.data.id, p_username: parsed.data.username || null, p_space: parsed.data.space }, "shared");
}

export async function revokeShare(formData: FormData): Promise<void> {
  const id = z.uuid().safeParse(formData.get("share"));
  if (!id.success) redirect("/understanding?problem=not_found");
  await act("revoke_share", { p_share: id.data }, "revoked");
}
