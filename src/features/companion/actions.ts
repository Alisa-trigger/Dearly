"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { supabaseDiaryStore } from "./core/diary-store";
import { aiErrorMessage } from "./core/errors";
import { findDates, type DateSuggestion } from "./core/find-dates";
import { geminiModel } from "./core/model";
import { askPersonalAgent, SHARED, type Source, type Turn } from "./core/personal-agent";
import { suggestPrompts } from "./core/card-prompts";
import { aiProvider, redact } from "./core/provider";
import { plannerReader } from "./core/planner-store";
import type { CardSource, Proposal } from "./core/planner-tools";
import { sharedMemoryStore } from "./core/shared-store";
import type { SupabaseClient } from "@supabase/supabase-js";
import { KINDS, type Kind } from "@/features/understanding/schemas";
import { suggestWriting, WRITING_TASKS, type WritingSuggestion, type WritingTask } from "./core/writing";
import { companionStatus, CONSENT_VERSION } from "./server/consent";
import { allowCall } from "./server/limits";

export type Message = Turn & { sources?: Source[]; proposals?: Proposal[]; cards?: CardSource[] };
export type ChatState = { messages: Message[]; error?: string };
export type DatesState = { suggestions?: DateSuggestion[]; error?: string };

const LIMITED = "You have asked a lot in a short time. Please wait a little.";
const OFF = "Your companion is turned off.";

/** Stops the person waiting indefinitely when the network or the model is slow. */
async function withDeadline<T>(work: Promise<T>, ms = 120_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("deadline")), ms);
  });
  try {
    return await Promise.race([work, limit]);
  } finally {
    clearTimeout(timer);
  }
}

function failure(error: unknown): string {
  const status = (error as { status?: number }).status;
  // Sign-in and permission errors describe the setup, not what was written, so their
  // reason is logged. Other messages are left out because they could quote a request.
  const reason = (status === 401 || status === 403) && error instanceof Error ? redact(error.message).slice(0, 600) : "";
  console.error("companion error", status ?? "", error instanceof Error ? error.name : "", reason);
  return aiErrorMessage(error);
}

/**
 * Whose words a question could send. Only needed for the test-data provider, which
 * must know that every one of them is a test account.
 */
async function whoseWords(client: SupabaseClient, userId: string, spaceId?: string): Promise<(string | null)[]> {
  if (aiProvider() === "vertex") return [];
  const me = await client.from("profiles").select("username").eq("id", userId).maybeSingle();
  const names: (string | null)[] = [me.data?.username ?? null];
  if (spaceId) {
    const [members, memories] = await Promise.all([
      client.rpc("list_space_members", { p_space: spaceId }),
      client.rpc("list_shared_memories", { p_space: spaceId }),
    ]);
    if (members.error || memories.error) return [null];
    names.push(...(members.data as { username: string }[]).map((m) => m.username));
    names.push(...(memories.data as { author_username: string }[]).map((m) => m.author_username));
  }
  return names;
}

export async function enableCompanion(formData: FormData): Promise<void> {
  const { supabase } = await requireUser();
  // Consent is only recorded when the person ticked the box after the notice.
  if (formData.get("understood") !== "yes") redirect("/companion?problem=confirm");
  const { error } = await supabase.auth.updateUser({
    data: { companion_consent: { version: CONSENT_VERSION, at: new Date().toISOString() } },
  });
  if (error) redirect("/companion?problem=save");
  revalidatePath("/companion");
  redirect("/companion");
}

export async function disableCompanion(): Promise<void> {
  const { supabase } = await requireUser();
  const { error } = await supabase.auth.updateUser({ data: { companion_consent: null } });
  if (error) redirect("/companion?problem=save");
  revalidatePath("/companion");
  redirect("/companion");
}

const question = z.string().trim().min(1, "Write a question first.").max(1000, "Please shorten your question.");

export async function askCompanion(state: ChatState, formData: FormData): Promise<ChatState> {
  const { supabase, userId, enabled } = await companionStatus();
  const messages = (state.messages ?? []).slice(-20);
  if (!enabled) return { messages, error: OFF };
  const parsed = question.safeParse(formData.get("question"));
  if (!parsed.success) return { messages, error: parsed.error.issues[0]?.message };
  if (!allowCall(userId)) return { messages, error: LIMITED };

  const sent = z.iso.date().safeParse(formData.get("today"));
  try {
    const answer = await withDeadline(
      askPersonalAgent({
        question: parsed.data,
        history: messages,
        today: sent.success ? sent.data : new Date().toISOString().slice(0, 10),
        store: supabaseDiaryStore(supabase, userId),
        model: geminiModel(await whoseWords(supabase, userId)),
        planner: plannerReader(supabase, { userId }, { sharedWithMe: aiProvider() === "vertex" }),
      }),
    );
    return {
      messages: [
        ...messages,
        { role: "user", text: parsed.data },
        { role: "companion", text: answer.reply, sources: answer.sources, proposals: answer.proposals, cards: answer.cards },
      ],
    };
  } catch (error) {
    return { messages, error: failure(error) };
  }
}

export type SharedSource = Source & { spreadId: string };
export type SharedState = { question?: string; reply?: string; sources?: SharedSource[]; proposals?: Proposal[]; cards?: CardSource[]; error?: string };

/** One question about one space. No earlier turns are sent, so withdrawn pages cannot linger. */
export async function askShared(_state: SharedState, formData: FormData): Promise<SharedState> {
  const { supabase, userId, enabled } = await companionStatus();
  if (!enabled) return { error: OFF };
  const space = z.uuid().safeParse(formData.get("spaceId"));
  const parsed = question.safeParse(formData.get("question"));
  if (!space.success) return { error: "That space could not be found." };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (!allowCall(userId)) return { error: LIMITED };

  const sent = z.iso.date().safeParse(formData.get("today"));
  const { store, spreadOf } = sharedMemoryStore(supabase, space.data);
  try {
    const answer = await withDeadline(
      askPersonalAgent({
        question: parsed.data,
        today: sent.success ? sent.data : new Date().toISOString().slice(0, 10),
        store,
        model: geminiModel(await whoseWords(supabase, userId, space.data)),
        persona: SHARED,
        // In test mode, reminder and event text is withheld: a former member could have written it.
        planner: aiProvider() === "vertex" ? plannerReader(supabase, { spaceId: space.data }) : undefined,
      }),
    );
    return {
      question: parsed.data,
      reply: answer.reply,
      proposals: answer.proposals,
      cards: answer.cards,
      sources: answer.sources.map((source) => ({ ...source, spreadId: spreadOf.get(source.id) ?? "" })),
    };
  } catch (error) {
    return { question: parsed.data, error: failure(error) };
  }
}

export async function findEntryDates(_state: DatesState, formData: FormData): Promise<DatesState> {
  const { supabase, userId, enabled } = await companionStatus();
  if (!enabled) return { error: OFF };
  const id = z.uuid().safeParse(formData.get("id"));
  const entry = id.success ? await supabaseDiaryStore(supabase, userId).get(id.data) : null;
  if (!entry) return { error: "That entry could not be found." };
  if (!allowCall(userId)) return { error: LIMITED };
  try {
    return { suggestions: await withDeadline(findDates(entry, geminiModel(await whoseWords(supabase, userId)))) };
  } catch (error) {
    return { error: failure(error) };
  }
}

/** Suggests wording or questions for the text the writer sends. Reads no memories, saves nothing. */
export async function helpWithWriting(task: WritingTask, text: string): Promise<{ suggestion?: WritingSuggestion; error?: string }> {
  const { supabase, userId, enabled } = await companionStatus();
  if (!enabled) return { error: OFF };
  // Arguments arrive from the browser, so their types are checked here.
  const input = z.object({ task: z.enum(WRITING_TASKS), text: z.string().max(60_000) }).safeParse({ task, text });
  if (!input.success) return { error: "That could not be read." };
  if (!allowCall(userId)) return { error: LIMITED };
  try {
    const model = geminiModel(await whoseWords(supabase, userId));
    return { suggestion: await withDeadline(suggestWriting(input.data.task, input.data.text, model)) };
  } catch (error) {
    return { error: failure(error) };
  }
}

/** Three possible questions for a card of one kind. Sends only the kind's name. */
export async function suggestCardQuestions(kind: Kind): Promise<{ questions?: string[]; error?: string }> {
  const { supabase, userId, enabled } = await companionStatus();
  if (!enabled) return { error: OFF };
  if (!KINDS.includes(kind)) return { error: "That could not be read." };
  if (!allowCall(userId)) return { error: LIMITED };
  try {
    const model = geminiModel(await whoseWords(supabase, userId));
    return { questions: await withDeadline(suggestPrompts(kind, model)) };
  } catch (error) {
    return { error: failure(error) };
  }
}
