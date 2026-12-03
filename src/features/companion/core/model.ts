/**
 * Gemini, through Vertex AI by default or the Developer API for test data (provider.ts).
 * Server only: imported by server code and tests, never by client components.
 */
import {
  FunctionCallingConfigMode,
  GoogleGenAI,
  ThinkingLevel,
  type Content,
  type FunctionDeclaration,
} from "@google/genai";
import { assertProviderAllows, clientOptions, defaultModel } from "./provider";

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

/** `usernames`: the asker and everyone whose words could be sent (see provider.ts). */
export function geminiModel(usernames: (string | null)[]): ModelClient {
  assertProviderAllows(usernames);
  return connect();
}

/**
 * For "Try Dearly AI" only. It skips the test-account check because everything that demo
 * sends is invented (features/demo). Never use it where a real person's words could be sent;
 * features/demo/ask.test.ts fails if anything else imports it.
 */
export function fictionalSampleModel(): ModelClient {
  return connect();
}

function connect(): ModelClient {
  const ai = new GoogleGenAI({ ...clientOptions(), httpOptions: { timeout: TIMEOUT_MS } });
  const model = defaultModel();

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
