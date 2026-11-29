/** Create, view, edit and delete through the app's forms, with a second user trying to get in. */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createBrowser } from "./browser";

config({ path: ".env.local", quiet: true });

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const ids: string[] = [];
const alice = createBrowser();
const bob = createBrowser();
let path: string;

async function signIn(browser: ReturnType<typeof createBrowser>) {
  const email = `e2e-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  ids.push(created.data.user.id);
  // Give the account a username, when the database supports it, so no prompt appears.
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  await client.auth.signInWithPassword({ email, password });
  await client.rpc("set_username", { p_username: `e2e_${randomUUID().slice(0, 8)}` });
  await browser.submit("/login", { email, password });
}

beforeAll(async () => {
  await signIn(alice);
  await signIn(bob);
});

afterAll(async () => {
  for (const id of ids) await admin.auth.admin.deleteUser(id);
});

const fields = { title: "Monal evening", body_text: "It was raining.", entry_date: "2026-11-29", mood: "Happy", tags: "family" };

describe("diary through the app", () => {
  it("shows an empty state, then saves an entry", async () => {
    expect(await (await alice.request("/diary")).text()).toContain("Your first page is waiting");
    const saved = await alice.submit("/diary/new", fields, "Save privately");
    const location = saved.headers.get("location") ?? "";
    expect(location).toMatch(/\/diary\/[0-9a-f-]{36}\?saved=1/);
    path = new URL(location, "http://localhost").pathname;
    const page = await (await alice.request(path)).text();
    expect(page).toContain("Monal evening");
    expect(page).toContain("It was raining.");
  });

  it("edits the entry", async () => {
    await alice.submit(`${path}/edit`, { ...fields, title: "Edited title" }, "Save privately");
    expect(await (await alice.request("/diary")).text()).toContain("Edited title");
  });

  it("keeps another user out", async () => {
    for (const target of [path, `${path}/edit`]) {
      const page = await (await bob.request(target)).text();
      expect(page).toContain("Entry not found");
      expect(page).not.toContain("It was raining.");
    }
    expect(await (await bob.request("/diary")).text()).not.toContain("Edited title");
  });

  it("deletes the entry", async () => {
    const response = await alice.submit(path, {}, "Yes, delete it");
    expect(response.headers.get("location")).toContain("/diary?deleted=1");
    expect(await (await alice.request("/diary")).text()).not.toContain("Edited title");
  });
});
