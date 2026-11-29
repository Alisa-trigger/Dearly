/** Two accounts invite, decline, accept and remove each other through the app's own forms. */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createBrowser } from "./browser";

config({ path: ".env.local", quiet: true });

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
const ids: string[] = [];
const amna = createBrowser();
const sara = createBrowser();
const names = { amna: "", sara: "" };
let space = "";

async function signIn(browser: ReturnType<typeof createBrowser>) {
  const email = `e2e-test-${randomUUID()}@example.com`;
  const password = `${randomUUID()}Aa1!`;
  const username = `e2e_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  ids.push(created.data.user.id);
  const client = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
  await client.auth.signInWithPassword({ email, password });
  await client.rpc("set_username", { p_username: username });
  await browser.submit("/login", { email, password });
  return username;
}

const html = async (browser: ReturnType<typeof createBrowser>, path: string) => (await browser.request(path)).text();

beforeAll(async () => {
  names.amna = await signIn(amna);
  names.sara = await signIn(sara);
});

afterAll(async () => {
  for (const id of ids) await admin.from("shared_spaces").delete().eq("owner_id", id);
  for (const id of ids) await admin.auth.admin.deleteUser(id);
});

const invite = () =>
  amna.submit(`/people?q=${names.sara}`, { spaceId: space, history: "new" }, "Send invitation");

describe("invitations through the app", () => {
  it("creates a space", async () => {
    const response = await amna.submit("/people", { name: "Me and Sara" }, "Create space");
    const location = response.headers.get("location") ?? "";
    expect(location).toMatch(/\/spaces\/[0-9a-f-]{36}\?ok=created/);
    space = location.split("/spaces/")[1].slice(0, 36);
    expect(await html(amna, `/spaces/${space}`)).toContain("Me and Sara");
    expect(await html(sara, `/spaces/${space}`)).toContain("Space not found");
  });

  it("finds a user by exact username and invites them, with no history by default", async () => {
    const search = await html(amna, `/people?q=${names.sara}`);
    expect(search).toContain(names.sara);
    expect(search).toContain("read pages written before joining?");
    expect((await invite()).headers.get("location")).toContain("ok=invited");
    const waiting = await html(sara, "/dashboard");
    expect(waiting).toContain("Me and Sara");
    expect(waiting).toContain("Earlier pages are not included.");
  });

  it("declines", async () => {
    const response = await sara.submit("/people", { answer: "decline" }, 'value="decline"');
    expect(response.headers.get("location")).toContain("ok=declined");
    expect(await html(sara, `/spaces/${space}`)).toContain("Space not found");
    expect(await html(sara, "/people")).not.toContain("Me and Sara");
    expect(await html(amna, "/people")).toContain("declined");
  });

  it("refuses an empty answer, then accepts", async () => {
    await invite();
    const empty = await sara.submit("/people", {}, 'value="accept"');
    expect(empty.headers.get("location")).toContain("problem=invalid_response");
    expect(await html(sara, `/spaces/${space}`)).toContain("Space not found");

    const response = await sara.submit("/people", { answer: "accept" }, 'value="accept"');
    expect(response.headers.get("location")).toContain("ok=accepted");
    const page = await html(sara, `/spaces/${space}`);
    expect(page).toContain("Me and Sara");
    expect(page).toContain("Reads pages from joining onwards");
    expect(page).toContain("Leave this space");
    expect(page).not.toContain("Yes, remove");
  });

  it("removes the member, who then sees nothing of the space", async () => {
    const response = await amna.submit(`/spaces/${space}`, {}, "Yes, remove");
    expect(response.headers.get("location")).toContain("ok=removed");
    expect(await html(sara, `/spaces/${space}`)).toContain("Space not found");
    expect(await html(sara, "/dashboard")).not.toContain("Me and Sara");
    expect(await html(sara, "/people")).not.toContain("Me and Sara");
  });
});
