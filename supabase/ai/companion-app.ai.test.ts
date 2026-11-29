/** Consent, chat with source links and Find dates through the built app, with real Gemini. */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createBrowser } from "../e2e/browser";

config({ path: ".env.local", quiet: true });

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
const browser = createBrowser();
let userId = "";
let entry = "";

beforeAll(async () => {
  const email = `e2e-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  userId = created.data.user.id;
  const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
  await client.auth.signInWithPassword({ email, password });
  await client.rpc("set_username", { p_username: `e2e_${randomUUID().replaceAll("-", "").slice(0, 12)}` });
  const written = await client
    .from("diary_entries")
    .insert({ title: "A rainy evening", body_text: "We went to Monal for my sister's birthday. Her graduation is on 20 March.", entry_date: "2026-03-12" })
    .select("id")
    .single();
  entry = written.data!.id;
  await browser.submit("/login", { email, password });
});

afterAll(async () => {
  if (userId) await admin.auth.admin.deleteUser(userId);
});

const html = async (path: string) => (await browser.request(path)).text();

describe("companion in the app", () => {
  it("is off until the box is ticked", async () => {
    const page = await html("/companion");
    expect(page).toContain("Your companion can read your private diary");
    expect(page).not.toContain('name="question"');
    expect(await html(`/diary/${entry}`)).not.toContain("Find dates</button>");
    const refused = await browser.submit("/companion", {}, "Turn my companion on");
    expect(refused.headers.get("location")).toContain("problem=confirm");
    expect(await html("/companion")).not.toContain('name="question"');
  });

  it("turns on after consent", async () => {
    await browser.submit("/companion", { understood: "yes" }, "Turn my companion on");
    expect(await html("/companion")).toContain('name="question"');
  });

  it("answers with a link to the original entry", async () => {
    const response = await browser.submit(
      "/companion",
      { question: "Where did we go for my sister's birthday?", today: "2026-11-29" },
      'name="question"',
    );
    const page = await response.text();
    expect(page).toContain("Monal");
    expect(page).toContain(`href="/diary/${entry}"`);
  });

  it("finds dates on the entry page", async () => {
    const response = await browser.submit(`/diary/${entry}`, {}, "Find dates");
    const page = await response.text();
    expect(page).toContain("Suggestions only. Nothing has been saved");
    expect(page).toContain("2026-03-20");
  });

  it("turns off again", async () => {
    await browser.submit("/companion", {}, "Turn my companion off");
    expect(await html("/companion")).not.toContain('name="question"');
    expect(await html(`/diary/${entry}`)).toContain("Meet your companion");
  });
});
