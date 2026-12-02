/**
 * Optional help finding a question for an Understanding Card. Only the name of the
 * kind of card is sent, never anything the person has written.
 */
import { z } from "zod";
import { KIND_INFO, KINDS, type Kind } from "@/features/understanding/schemas";
import type { ModelClient } from "./model";

export async function suggestPrompts(kind: Kind, model: ModelClient): Promise<string[]> {
  if (!KINDS.includes(kind)) throw new Error("invalid_kind");
  const raw = await model.json({
    system: "Suggest three short questions a person could answer to help the people close to them understand them. Ask about preferences and what helps, never about diagnoses, personality types, past trauma or other people. Each question is one plain sentence under 100 characters.",
    text: `Kind of card: ${KIND_INFO[kind].label}`,
    schema: { type: "object", properties: { questions: { type: "array", items: { type: "string" } } }, required: ["questions"] },
  });
  const parsed = z.object({ questions: z.array(z.string().trim().min(5).max(150)).min(1) }).safeParse(raw);
  if (!parsed.success) throw new Error("ai_bad_response");
  return parsed.data.questions.slice(0, 3);
}
