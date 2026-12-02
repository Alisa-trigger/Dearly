"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { reminderMoment } from "./format";
import { eventForm, eventMessage, eventSchema, REMIND } from "./schemas";

export type EventState = { error?: string; saved?: boolean; note?: string };

const refresh = () => {
  for (const path of ["/events", "/dashboard", "/reminders"]) revalidatePath(path);
};

/**
 * Creates or changes an event. A reminder is created only when the person chose one,
 * and the database decides whether this person may do either.
 */
export async function saveEvent(_state: EventState, formData: FormData): Promise<EventState> {
  const { supabase } = await requireUser();
  const parsed = eventSchema.safeParse(eventForm(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const input = parsed.data;

  const { data, error } = await supabase.rpc("save_event", {
    p_id: input.id,
    p_space: input.space,
    p_title: input.title,
    p_description: input.description,
    p_location: input.location,
    p_category: input.category,
    p_date: input.date,
    p_time: input.time,
    p_timezone: input.timezone,
    p_repeat: input.repeat,
    p_basis: input.basis,
    p_entries: input.source_entries.length ? input.source_entries : null,
    p_pages: input.source_pages.length ? input.source_pages : null,
  });
  const result = error ? { status: "error", id: null } : (data?.[0] as { status: string; id: string | null });
  if (result.status !== "ok") return { error: eventMessage(result.status) };

  let note = "";
  if (!input.id && input.remind !== "none" && result.id) {
    const when = reminderMoment(input.date, input.time, input.remind);
    const suffix = input.remind === "same_day" ? "" : input.remind === "day_before" ? " (tomorrow)" : " (next week)";
    const reminder = await supabase.rpc("save_reminder", {
      p_id: null, p_space: input.space, p_title: `${input.title}${suffix}`.slice(0, 200),
      p_notes: `Reminder for the event “${input.title}”.`, p_local: `${when.date} ${when.time}`,
      p_timezone: input.timezone, p_repeat: input.repeat, p_source_entry: null, p_source_pages: null, p_event: result.id,
    });
    const status = reminder.error ? "error" : (reminder.data?.[0]?.status as string);
    note = status === "ok" ? "A reminder was added too." : "The event was saved, but the reminder could not be added.";
  }
  refresh();
  if (input.id) redirect("/events?ok=saved");
  return { saved: true, note };
}

async function act(fn: string, args: Record<string, unknown>, done: string): Promise<never> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc(fn, args);
  const status: string = error ? "error" : data;
  refresh();
  redirect(status === "ok" ? `/events?ok=${done}` : `/events?problem=${encodeURIComponent(status)}`);
}

const id = z.uuid();

export async function deleteEvent(formData: FormData): Promise<void> {
  const input = id.safeParse(formData.get("id"));
  if (!input.success) redirect("/events?problem=error");
  await act("delete_event", { p_id: input.data }, "deleted");
}

export async function detachEvent(formData: FormData): Promise<void> {
  const input = id.safeParse(formData.get("id"));
  if (!input.success) redirect("/events?problem=error");
  await act("detach_event_sources", { p_id: input.data }, "detached");
}

/** Adds one reminder to an event the person asked for. */
export async function addEventReminder(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  const input = z.object({ id, when: z.enum(REMIND).exclude(["none"]), timezone: z.string().min(1).max(64) }).safeParse(Object.fromEntries(formData));
  if (!input.success) redirect("/events?problem=error");
  const { data: event } = await supabase.from("events").select("title, starts_on, starts_at, timezone, repeat, space_id").eq("id", input.data.id).maybeSingle();
  if (!event) redirect("/events?problem=not_found");
  const when = reminderMoment(event.starts_on, event.starts_at, input.data.when);
  const suffix = input.data.when === "same_day" ? "" : input.data.when === "day_before" ? " (tomorrow)" : " (next week)";
  const { data, error } = await supabase.rpc("save_reminder", {
    p_id: null, p_space: event.space_id, p_title: `${event.title}${suffix}`.slice(0, 200),
    p_notes: `Reminder for the event “${event.title}”.`, p_local: `${when.date} ${when.time}`,
    p_timezone: event.timezone, p_repeat: event.repeat, p_source_entry: null, p_source_pages: null, p_event: input.data.id,
  });
  const status = error ? "error" : (data?.[0]?.status as string);
  refresh();
  redirect(status === "ok" ? "/events?ok=reminded" : `/events?problem=${encodeURIComponent(status)}`);
}
