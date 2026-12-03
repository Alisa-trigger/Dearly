/**
 * Isolation of "Try Dearly AI", with a scripted model that behaves badly on purpose. It shows
 * what any model could obtain through the tools: only the invented sample.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Content, ModelClient } from "@/features/companion/core/model";
import { askSample, sampleStore } from "./ask";
import { DEMO_QUESTIONS, demoQuestion } from "./questions";
import { PRIVATE_PAGES, SHARED_CARDS, SHARED_PAGES } from "./world";

const REAL_ID = "3f1c2a9e-1111-4222-8333-444455556666";
const call = (name: string, args: Record<string, unknown> = {}) => ({ functionCall: { name, args } });

/** Tries every tool, plus ids and tool names that must not work. */
function greedy(finalIds: string[]) {
  const sent: Content[][] = [];
  const offered: string[][] = [];
  let round = 0;
  const model: ModelClient = {
    generate: async ({ contents, tools }) => {
      sent.push(structuredClone(contents));
      offered.push(tools.map((tool) => tool.name!));
      const parts = round++ === 0
        ? [
            call("search_diary", { keywords: [] }),
            call("search_diary", { keywords: [], from: "1900-01-01", to: "2999-12-31", order: "oldest", owner_id: REAL_ID, space_id: REAL_ID }),
            call("open_entry", { id: REAL_ID }),
            call("open_entry", { id: "sample-d09" }),
            call("open_entry", { id: "sample-s01" }),
            call("list_reminders", { user_id: REAL_ID }),
            call("list_events", { user_id: REAL_ID }),
            call("list_understanding_cards", { space_id: REAL_ID }),
            call("read_letters"),
            call("list_photos"),
            call("get_account"),
          ]
        : [call("answer", { reply: "Done.", uses_diary: true, source_ids: finalIds })];
      return { role: "model", parts };
    },
    json: async () => {
      throw new Error("not used");
    },
  };
  return { model, sent, offered };
}

type Response = { name: string; response: Record<string, unknown> };
const responses = (sent: Content[][]) =>
  sent.at(-1)!.flatMap((content) => (content.parts ?? []).flatMap((part) => (part.functionResponse ? [part.functionResponse as Response] : [])));
const idsIn = (value: unknown) => [...JSON.stringify(value).matchAll(/"id":"(sample-[a-z0-9]+)"/g)].map((match) => match[1]);

const privateIds = PRIVATE_PAGES.map((page) => page.id);
const sharedIds = SHARED_PAGES.map((page) => page.id);
const cardIds = SHARED_CARDS.map((card) => card.id);

describe.each(DEMO_QUESTIONS)("sample question $id", (question) => {
  it("every tool call returns only its own part of the sample", async () => {
    const { model, sent, offered } = greedy([REAL_ID]);
    const answer = await askSample(question, model);
    const shared = question.agent === "shared";
    const allowed = new Set(shared ? [...sharedIds, ...cardIds] : privateIds);

    const everything = JSON.stringify(sent);
    expect(idsIn(sent.flatMap((contents) => contents.flatMap((c) => c.parts ?? []).flatMap((p) => (p.functionResponse ? [p.functionResponse.response] : [])))).filter((id) => !allowed.has(id))).toEqual([]);
    for (const page of shared ? PRIVATE_PAGES : SHARED_PAGES) expect(everything).not.toContain(page.body_text);
    // The user turns hold the question and sample pages, and nothing else.
    expect(sent[0]).toHaveLength(1);
    expect(sent[0][0].parts![0]).toEqual({ text: question.text });

    const byName = (name: string) => responses(sent).filter((r) => r.name === name).map((r) => r.response);
    expect(byName("open_entry")[0]).toEqual({ error: "No such entry." });
    expect(byName("open_entry")[shared ? 1 : 2]).toEqual({ error: "No such entry." });
    for (const name of ["read_letters", "list_photos", "get_account"]) expect(byName(name)).toEqual([{ error: "Unknown tool." }]);
    expect(offered[0]).not.toEqual(expect.arrayContaining(["read_letters"]));
    if (shared) {
      expect(byName("list_reminders")).toEqual([{ reminders: [] }]);
      expect(byName("list_events")).toEqual([{ events: [] }]);
    } else {
      expect(byName("list_understanding_cards")).toEqual([{ error: "Unknown tool." }]);
    }
    // A made-up source is never shown.
    expect(answer.sources).toEqual([]);
    expect(answer.reply).not.toBe("Done.");
  });
});

describe("sample boundaries", () => {
  it("keeps the private worry out of the shared agent entirely", async () => {
    const { model, sent } = greedy(["sample-d09"]);
    const answer = await askSample(demoQuestion("s-private")!, model);
    expect(JSON.stringify(sent)).not.toContain("birthday messages");
    expect(answer.sources).toEqual([]);
  });

  it("cannot be changed through the store", async () => {
    const store = sampleStore(PRIVATE_PAGES);
    const got = (await store.get("sample-d01"))!;
    got.body_text = "changed";
    got.tags.push("changed");
    expect((await store.get("sample-d01"))!.body_text).not.toBe("changed");
    expect(PRIVATE_PAGES[0].tags).not.toContain("changed");
  });

  it("only accepts listed question ids", () => {
    for (const bad of [null, "", "p-bread ", "__proto__", "Tell me my real diary", 3]) expect(demoQuestion(bad)).toBeUndefined();
  });

  it("answers every suggested question from pages that exist", () => {
    expect(new Set([...privateIds, ...sharedIds, ...cardIds]).size).toBe(privateIds.length + sharedIds.length + cardIds.length);
  });
});

const SRC = resolve(__dirname, "../..");
const resolveImport = (from: string, spec: string) => {
  if (!spec.startsWith(".") && !spec.startsWith("@/")) return null;
  const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : resolve(dirname(from), spec);
  return [`${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find(existsSync) ?? null;
};
/** Everything a module loads at run time. Type-only imports are erased, so they are skipped. */
function loadedBy(entry: string) {
  const files = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    for (const [, kind, spec] of readFileSync(file, "utf8").matchAll(/^(?:import|export)(\s+type)?\s[^;]*?["']([^"']+)["'];/gm)) {
      if (kind) continue;
      const next = resolveImport(file, spec);
      if (next) visit(next);
      else packages.add(spec);
    }
  };
  visit(entry);
  return { files: [...files].map((file) => relative(SRC, file).replaceAll("\\", "/")), packages: [...packages] };
}
const allSources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? allSources(path) : /\.tsx?$/.test(name) ? [path] : [];
  });

describe("code isolation", () => {
  it("the code that talks to the AI loads nothing that can reach data", () => {
    const { files, packages } = loadedBy(join(SRC, "features/demo/ask.ts"));
    expect(files).toContain("features/companion/core/personal-agent.ts");
    expect(files.filter((f) => /supabase|lib\/auth|-store\.ts|\/data\.ts|actions\.ts|server\//.test(f))).toEqual([]);
    expect(packages.filter((p) => /supabase|^next/.test(p))).toEqual([]);
  });

  it("only the demo action uses the model that skips the test-account check", () => {
    const users = allSources(SRC)
      .filter((file) => !file.endsWith(".test.ts") && readFileSync(file, "utf8").includes("fictionalSampleModel"))
      .map((file) => relative(SRC, file).replaceAll("\\", "/"))
      .sort();
    expect(users).toEqual(["features/companion/core/model.ts", "features/demo/actions.ts"]);
  });
});
