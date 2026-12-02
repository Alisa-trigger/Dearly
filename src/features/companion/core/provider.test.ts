import { describe, expect, it } from "vitest";
import { aiProvider, assertProviderAllows, clientOptions, defaultModel, redact } from "./provider";

const developer = { AI_PROVIDER: "developer", GEMINI_API_KEY: "k", AI_SYNTHETIC_USERNAMES: "test_amna, test_sara" };

describe("AI provider", () => {
  it("is Vertex AI unless explicitly changed, and refuses unknown names", () => {
    expect(aiProvider({})).toBe("vertex");
    expect(aiProvider({ GEMINI_API_KEY: "k" })).toBe("vertex");
    expect(() => aiProvider({ AI_PROVIDER: "gemini" })).toThrow("ai_not_configured");
    expect(clientOptions({ GOOGLE_CLOUD_PROJECT: "p" })).toMatchObject({ vertexai: true, project: "p", location: "us" });
  });

  it("uses the key only for the developer service, which never falls back to Vertex", () => {
    expect(clientOptions({ ...developer, GOOGLE_GENAI_USE_ENTERPRISE: "true", GOOGLE_CLOUD_PROJECT: "p" })).toEqual({ vertexai: false, apiKey: "k" });
    expect(() => clientOptions({ AI_PROVIDER: "developer" })).toThrow("ai_not_configured");
  });

  it("lets the unpaid service see only listed test accounts", () => {
    expect(() => assertProviderAllows(["test_amna", "test_sara"], developer)).not.toThrow();
    for (const names of [["real_person"], ["test_amna", "real_person"], ["test_amna", null], []]) {
      expect(() => assertProviderAllows(names, developer)).toThrow("ai_synthetic_only");
    }
    expect(() => assertProviderAllows(["test_amna"], { ...developer, AI_SYNTHETIC_USERNAMES: "" })).toThrow("ai_synthetic_only");
    expect(() => assertProviderAllows(["real_person"], {})).not.toThrow();
  });

  it("removes key-shaped text from messages", () => {
    expect(redact("bad AIzaSyA1234567890abcdef and ?key=abc123&x=1")).toBe("bad [removed] and ?[removed]&x=1");
  });
});

describe("default model", () => {
  it("keeps gemini-3.8-flash on Vertex AI and a lite model on the free tier, unless overridden", () => {
    expect(defaultModel({})).toBe("gemini-3.8-flash");
    expect(defaultModel({ AI_PROVIDER: "developer" })).toBe("gemini-3.5-flash-lite");
    expect(defaultModel({ AI_PROVIDER: "developer", GEMINI_MODEL: "gemini-3.8-flash" })).toBe("gemini-3.8-flash");
    expect(defaultModel({ GEMINI_MODEL: "other" })).toBe("other");
  });
});
