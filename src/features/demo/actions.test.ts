/** The demo action: who may ask, what is read from the request, and when nothing is sent. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  rpc: vi.fn(),
  from: vi.fn(),
  model: vi.fn(),
  generate: vi.fn(),
}));
vi.mock("@/lib/auth/require-user", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/features/companion/core/model", () => ({ fictionalSampleModel: mocks.model }));

async function fresh() {
  vi.resetModules();
  return (await import("./actions")).askDemo;
}
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};
const signedIn = (userId: string) => mocks.requireUser.mockResolvedValue({ userId, supabase: { rpc: mocks.rpc, from: mocks.from } });

beforeEach(() => {
  vi.clearAllMocks();
  signedIn("user-a");
  mocks.rpc.mockResolvedValue({ data: "ok", error: null });
  mocks.generate.mockResolvedValue({ role: "model", parts: [{ functionCall: { name: "answer", args: { reply: "Hello.", uses_diary: false, source_ids: [] } } }] });
  mocks.model.mockReturnValue({ generate: mocks.generate, json: vi.fn() });
});

describe("askDemo", () => {
  it("refuses a signed-out visitor before anything else", async () => {
    mocks.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));
    const askDemo = await fresh();
    await expect(askDemo({}, form({ questionId: "p-bread" }))).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.model).not.toHaveBeenCalled();
  });

  it("sends only the listed question, ignoring any other field", async () => {
    const askDemo = await fresh();
    await askDemo({}, form({ questionId: "p-bread", question: "MY-REAL-SECRET", spaceId: "real-space", history: "MY-REAL-SECRET" }));
    const sent = JSON.stringify(mocks.generate.mock.calls);
    expect(sent).toContain("cardamom bread");
    expect(sent).not.toMatch(/MY-REAL-SECRET|real-space|user-a/);
    // The only database call is the counter; no table is read.
    expect(mocks.rpc.mock.calls).toEqual([["claim_demo_question"]]);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("refuses free text in place of an id", async () => {
    const askDemo = await fresh();
    expect(await askDemo({}, form({ questionId: "What is in my diary?" }))).toEqual({ error: "Please choose one of the questions." });
    expect(mocks.model).not.toHaveBeenCalled();
  });

  it.each(["user_minute", "user_day", "busy", "day_full", "not_allowed"])("sends nothing when the database says %s", async (verdict) => {
    mocks.rpc.mockResolvedValue({ data: verdict, error: null });
    const askDemo = await fresh();
    expect((await askDemo({}, form({ questionId: "p-hunza" }))).error).toBeTruthy();
    expect(mocks.model).not.toHaveBeenCalled();
  });

  it("fails closed when the limit cannot be checked", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "missing function" } });
    const askDemo = await fresh();
    expect((await askDemo({}, form({ questionId: "p-hunza" }))).error).toContain("Nothing was sent");
    expect(mocks.model).not.toHaveBeenCalled();
  });

  it("limits each account in memory too, separately", async () => {
    const askDemo = await fresh();
    const results = [];
    for (let i = 0; i < 9; i++) results.push(await askDemo({}, form({ questionId: "p-bread" })));
    expect(results.slice(0, 8).every((r) => r.answer)).toBe(true);
    expect(results[8].error).toBeTruthy();
    signedIn("user-b");
    expect((await askDemo({}, form({ questionId: "p-bread" }))).answer).toBeTruthy();
  });
});
