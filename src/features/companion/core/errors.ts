/** Turns a model failure into words for the person. Never includes the request. */
export function aiErrorMessage(error: unknown): string {
  const { status, message = "" } = (error ?? {}) as { status?: number; message?: string };
  if (message === "writing_too_long") return "Writing help works on up to 6,000 characters at a time.";
  if (message === "writing_empty") return "Write a few words first.";
  if (message === "ai_synthetic_only") return "AI is in test mode and only works with designated test accounts. Nothing was sent.";
  if (status === 403 && message.includes("BILLING_DISABLED")) {
    return "AI features are not switched on for Dearly yet. Your writing is not affected.";
  }
  if (status === 429) return "The AI service has reached its limit for now. Please try again later.";
  return "Your companion could not answer just now. Your writing is not affected.";
}
