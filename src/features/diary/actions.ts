"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { entryId, entrySchema } from "./schemas";

export type EntryFormValues = Record<"title" | "body_text" | "entry_date" | "mood" | "tags", string>;
export type EntryState = { error?: string; values?: EntryFormValues };

function readValues(formData: FormData): EntryFormValues {
  const text = (name: string) => String(formData.get(name) ?? "");
  return {
    title: text("title"),
    body_text: text("body_text"),
    entry_date: text("entry_date"),
    mood: text("mood"),
    tags: text("tags"),
  };
}

/** Creates an entry, or updates it when the form carries an id. */
export async function saveEntry(_state: EntryState, formData: FormData): Promise<EntryState> {
  const { supabase, userId } = await requireUser();
  // Returned on failure so that nothing the person wrote is lost.
  const values = readValues(formData);
  const parsed = entrySchema.safeParse(values);
  if (!parsed.success) return { values, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const rawId = formData.get("id");
  let query;
  if (rawId === null) {
    query = supabase.from("diary_entries").insert(parsed.data).select("id").single();
  } else {
    const id = entryId.safeParse(rawId);
    if (!id.success) return { values, error: "This entry could not be found." };
    query = supabase
      .from("diary_entries")
      .update(parsed.data)
      .eq("id", id.data)
      .eq("owner_id", userId)
      .select("id")
      .single();
  }

  const { data, error } = await query;
  if (error || !data) return { values, error: "Your entry could not be saved. Your text is still here; try again." };

  revalidatePath("/diary");
  redirect(`/diary/${data.id}?saved=1`);
}

export async function deleteEntry(formData: FormData): Promise<void> {
  const { supabase, userId } = await requireUser();
  const id = entryId.safeParse(formData.get("id"));
  if (!id.success) redirect("/diary");

  const { data, error } = await supabase
    .from("diary_entries")
    .delete()
    .eq("id", id.data)
    .eq("owner_id", userId)
    .select("id");
  if (error || !data?.length) redirect(`/diary/${id.data}?failed=1`);

  revalidatePath("/diary");
  redirect("/diary?deleted=1");
}
