"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { reminderForm, reminderMessage, reminderSchema } from "./schemas";

export type ReminderState = { error?: string; saved?: boolean };

const refresh = () => {
  revalidatePath("/reminders");
  revalidatePath("/dashboard");
};

/** Creates or changes a reminder. The database decides whether this person may. */
export async function saveReminder(_state: ReminderState, formData: FormData): Promise<ReminderState> {
  const { supabase } = await requireUser();
  const parsed = reminderSchema.safeParse(reminderForm(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const input = parsed.data;
  const { data, error } = await supabase.rpc("save_reminder", {
    p_id: input.id,
    p_space: input.space,
    p_title: input.title,
    p_notes: input.notes,
    p_local: `${input.date} ${input.time}`,
    p_timezone: input.timezone,
    p_repeat: input.repeat,
    p_source_entry: input.source_entry,
    p_source_pages: input.source_pages.length ? input.source_pages : null,
    p_event: input.event,
  });
  const status: string = error ? "error" : (data?.[0]?.status ?? "error");
  if (status !== "ok") return { error: reminderMessage(status) };
  refresh();
  if (input.id) redirect("/reminders?ok=saved");
  return { saved: true };
}

async function act(fn: string, args: Record<string, unknown>, done: string): Promise<never> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc(fn, args);
  const status: string = error ? "error" : data;
  refresh();
  redirect(status === "ok" ? `/reminders?ok=${done}` : `/reminders?problem=${encodeURIComponent(status)}`);
}

const id = z.uuid();

export async function completeReminder(formData: FormData): Promise<void> {
  const input = z.object({ id, due: z.string().min(10).max(40) }).safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/reminders?problem=error");
  await act("complete_reminder", { p_id: input.data.id, p_due: input.data.due }, "completed");
}

export async function reopenReminder(formData: FormData): Promise<void> {
  const input = id.safeParse(formData.get("id"));
  if (!input.success) redirect("/reminders?problem=error");
  await act("reopen_reminder", { p_id: input.data }, "reopened");
}

export async function detachReminder(formData: FormData): Promise<void> {
  const input = id.safeParse(formData.get("id"));
  if (!input.success) redirect("/reminders?problem=error");
  await act("detach_reminder_source", { p_id: input.data }, "detached");
}

export async function deleteReminder(formData: FormData): Promise<void> {
  const input = id.safeParse(formData.get("id"));
  if (!input.success) redirect("/reminders?problem=error");
  await act("delete_reminder", { p_id: input.data }, "deleted");
}
