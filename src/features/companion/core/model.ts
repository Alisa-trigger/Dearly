/**
 * Gemini on Vertex AI, using Application Default Credentials (no API key).
 * Server only: imported by server code and tests, never by client components.
 */
import {
  FunctionCallingConfigMode,
  GoogleGenAI,
  ThinkingLevel,
  type Content,
  type FunctionDeclaration,
} from "@google/genai";
import { hostedGoogleAuth } from "./vercel-auth";

export type { Content };
export type ToolDeclaration = FunctionDeclaration;

export type ModelClient = {
  /** One turn with tools: the model must call one of `allowed`. */
  generate(request: {
    system: string;
    contents: Content[];
    tools: ToolDeclaration[];
    allowed: string[];
  }): Promise<Content & { parts: NonNullable<Content["parts"]> }>;
  /** One turn that returns JSON matching `schema`. */
  json(request: { system: string; text: string; schema: unknown }): Promise<unknown>;
};

// Calls in the `us` region have been seen to take from 4 to over 30 seconds.
const TIMEOUT_MS = 45_000;
const thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };

/** One retry for a slow or briefly unavailable service. Other errors are not retried. */
export async function withRetry<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    const { status, name } = error as { status?: number; name?: string };
    if (status === 503 || status === 504 || name === "AbortError") return call();
    throw error;
  }
}

export function geminiModel(): ModelClient {
  const project = process.env.GOOGLE_CLOUD_PROJECT;
  if (!project) throw new Error("ai_not_configured");
  const ai = new GoogleGenAI({
    vertexai: true,
    project,
    location: process.env.GOOGLE_CLOUD_LOCATION || "us",
    httpOptions: { timeout: TIMEOUT_MS },
    googleAuthOptions: hostedGoogleAuth(),
  });
  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

  return {
    async generate({ system, contents, tools, allowed }) {
      const response = await withRetry(() => ai.models.generateContent({
        model,
        contents,
        config: {
          thinkingConfig,
          systemInstruction: system,
          maxOutputTokens: 4096,
          tools: [{ functionDeclarations: tools }],
          toolConfig: {
            functionCallingConfig: { mode: FunctionCallingConfigMode.ANY, allowedFunctionNames: allowed },
          },
        },
      }));
      const content = response.candidates?.[0]?.content;
      if (!content?.parts?.length) throw new Error("ai_empty_response");
      return { ...content, parts: content.parts };
    },
    async json({ system, text, schema }) {
      const response = await withRetry(() => ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text }] }],
        config: {
          thinkingConfig,
          systemInstruction: system,
          maxOutputTokens: 4096,
          responseMimeType: "application/json",
          responseJsonSchema: schema,
        },
      }));
      if (!response.text) throw new Error("ai_empty_response");
      return JSON.parse(response.text);
    },
  };
}
