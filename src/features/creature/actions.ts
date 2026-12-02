"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { getCompanion } from "./data";
import { companionSchema, lockedItems } from "./schema";

export type SaveState = { error?: string };

/** Saves the person's companion. Choices are checked here, and accessories must be earned. */
export async function saveCompanion(_state: SaveState, formData: FormData): Promise<SaveState> {
  const { supabase } = await requireUser();
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("companion") ?? ""));
  } catch {
    return { error: "That companion could not be read. Please try again." };
  }
  const parsed = companionSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your choices." };
  const { entries } = await getCompanion();
  const locked = lockedItems(parsed.data.config, entries);
  if (locked.length) return { error: `${locked.join(", ")} ${locked.length === 1 ? "is" : "are"} not unlocked yet.` };
  const { data, error } = await supabase.rpc("save_companion", { p_name: parsed.data.name, p_species: parsed.data.species, p_config: parsed.data.config });
  if (error || data !== "ok") return { error: "Your companion could not be saved. Please try again." };
  redirect("/companion/creator?saved=1");
}

export async function resetCompanion(): Promise<void> {
  const { supabase } = await requireUser();
  await supabase.rpc("reset_companion");
  redirect("/companion/creator?reset=1");
}
