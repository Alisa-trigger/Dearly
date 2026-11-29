/**
 * Submits the real forms of the built app: register, login, session, logout.
 * Requires Supabase "Confirm email" off and ALLOW_UNCONFIRMED_SIGNUPS=true.
 * Creates one disposable user and deletes it.
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, describe, expect, it } from "vitest";
import { createBrowser } from "./browser";

config({ path: ".env.local", quiet: true });

const email = `e2e-test-${randomUUID()}@example.com`;
const password = `${randomUUID()}Aa1!`;
const { jar, request, submit } = createBrowser();

afterAll(async () => {
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data } = await admin.auth.admin.listUsers({ perPage: 200 });
  const user = data.users.find((candidate) => candidate.email === email);
  if (user) await admin.auth.admin.deleteUser(user.id);
});

describe("authentication through the app", () => {
  it("protects the dashboard when signed out", async () => {
    const response = await request("/dashboard");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/login");
  });

  it("registers and opens a session with a profile", async () => {
    const response = await submit("/register", { username: `e2e_${randomUUID().slice(0, 8)}`, displayName: "E2E Person", email, password });
    expect(response.headers.get("location")).toContain("/dashboard");
    const dashboard = await request("/dashboard");
    expect(dashboard.status).toBe(200);
    expect(await dashboard.text()).toContain("E2E Person");
  });

  it("keeps the session and skips the login page", async () => {
    expect((await request("/dashboard")).status).toBe(200);
    expect((await request("/login")).headers.get("location")).toContain("/dashboard");
  });

  it("logs out and blocks the dashboard", async () => {
    await submit("/dashboard", {}, "Sign out");
    expect((await request("/dashboard")).status).toBe(307);
  });

  it("rejects a wrong password and accepts the right one", async () => {
    const wrong = await submit("/login", { email, password: "not-the-password" });
    expect(await wrong.text()).toContain("incorrect");
    const right = await submit("/login", { email, password });
    expect(right.headers.get("location")).toContain("/dashboard");
    expect((await request("/dashboard")).status).toBe(200);
  });

  it("does not offer password reset", async () => {
    jar.clear();
    expect((await request("/forgot-password")).status).toBe(404);
    expect(await (await request("/login")).text()).not.toContain("Forgot password");
  });
});
