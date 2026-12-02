/**
 * Which Gemini service answers. Vertex AI is the default. The Developer API's free
 * tier may use what is sent to improve Google's products and let people review it,
 * so it only answers when everyone whose words could be sent is a listed test account.
 */
import type { GoogleGenAIOptions } from "@google/genai";
import { hostedGoogleAuth } from "./vercel-auth";

type Env = Record<string, string | undefined>;
export type Provider = "vertex" | "developer";

export function aiProvider(env: Env = process.env): Provider {
  const chosen = env.AI_PROVIDER || "vertex";
  // An unknown value stops AI rather than guessing where data may go.
  if (chosen !== "vertex" && chosen !== "developer") throw new Error("ai_not_configured");
  return chosen;
}

/** `usernames`: the asker and everyone else whose words could be sent. */
export function assertProviderAllows(usernames: (string | null | undefined)[], env: Env = process.env): void {
  if (aiProvider(env) === "vertex") return;
  const test = new Set((env.AI_SYNTHETIC_USERNAMES ?? "").split(",").map((name) => name.trim()).filter(Boolean));
  if (!usernames.length || !usernames.every((name) => name && test.has(name))) throw new Error("ai_synthetic_only");
}

/**
 * Vertex AI keeps gemini-3.8-flash. The free Developer API defaults to gemini-3.5-flash-lite:
 * on 2026-12-02 gemini-3.8-flash and gemini-3.7-flash answered "high demand" (503) and
 * gemini-2.5-flash was closed to new keys. GEMINI_MODEL overrides either.
 */
export const defaultModel = (env: Env = process.env) =>
  env.GEMINI_MODEL || (aiProvider(env) === "developer" ? "gemini-3.5-flash-lite" : "gemini-3.8-flash");

export function clientOptions(env: Env = process.env): GoogleGenAIOptions {
  if (aiProvider(env) === "developer") {
    if (!env.GEMINI_API_KEY) throw new Error("ai_not_configured");
    // Set explicitly: other variables must not switch the client back to Vertex AI.
    return { vertexai: false, apiKey: env.GEMINI_API_KEY };
  }
  const project = env.GOOGLE_CLOUD_PROJECT;
  if (!project) throw new Error("ai_not_configured");
  return { vertexai: true, project, location: env.GOOGLE_CLOUD_LOCATION || "us", googleAuthOptions: hostedGoogleAuth(env) };
}

/** Removes anything shaped like a key before a message is logged. */
export const redact = (message: string) => message.replace(/(AIza|AQ\.)[A-Za-z0-9_.-]{10,}|key=[^&\s"]+/g, "[removed]");
