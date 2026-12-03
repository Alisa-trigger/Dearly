"use server";

import { aiErrorMessage } from "@/features/companion/core/errors";
import { fictionalSampleModel } from "@/features/companion/core/model";
import { allowCall } from "@/features/companion/server/limits";
import { requireUser } from "@/lib/auth/require-user";
import { askSample, type DemoAnswer } from "./ask";
import { DEMO_REFUSALS, DEMO_UNAVAILABLE } from "./messages";
import { demoQuestion } from "./questions";

export type DemoState = { questionId?: string; answer?: DemoAnswer; error?: string };

// The sample never changes, so an answer can be reused. Saves the free quota while judging.
const answers = new Map<string, { answer: DemoAnswer; at: number }>();
const KEEP_MS = 30 * 60_000;

/**
 * One demo question. The session is used only to identify who is asking and to count it.
 * Only the question id is read from the request; any other field is ignored.
 */
export async function askDemo(_state: DemoState, formData: FormData): Promise<DemoState> {
  const { supabase, userId } = await requireUser();
  const question = demoQuestion(formData.get("questionId"));
  if (!question) return { error: "Please choose one of the questions." };
  const questionId = question.id;
  if (!allowCall(`demo:${userId}`)) return { questionId, error: DEMO_REFUSALS.user_minute };

  const kept = answers.get(questionId);
  if (kept && Date.now() - kept.at < KEEP_MS) return { questionId, answer: kept.answer };

  // Counted in the database, across servers. If it cannot be counted, nothing is sent.
  const claim = await supabase.rpc("claim_demo_question");
  if (claim.error) return { questionId, error: DEMO_UNAVAILABLE };
  if (claim.data !== "ok") return { questionId, error: DEMO_REFUSALS[claim.data as string] ?? DEMO_UNAVAILABLE };

  try {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("deadline")), 90_000);
    });
    const answer = await Promise.race([askSample(question, fictionalSampleModel()), late]).finally(() => clearTimeout(timer));
    // Only grounded answers are kept, so one weak reply is not repeated to every judge.
    if (answer.sources.length || answer.cards.length) answers.set(questionId, { answer, at: Date.now() });
    return { questionId, answer };
  } catch (error) {
    console.error("demo error", (error as { status?: number }).status ?? "", error instanceof Error ? error.name : "");
    return { questionId, error: aiErrorMessage(error) };
  }
}
