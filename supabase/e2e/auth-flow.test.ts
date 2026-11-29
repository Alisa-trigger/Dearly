/**
 * Submits the real forms of the built app: register, login, session, logout.
 * Requires Supabase "Confirm email" off and ALLOW_UNCONFIRMED_SIGNUPS=true.
 * Creates one disposable user and deletes it.
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { afterAll, describe, expect, it } from "vitest";

config({ path: ".env.local", quiet: true });

const BASE = "http://localhost:3123";
const email = `e2e-test-${randomUUID()}@example.com`;
const password = `${randomUUID()}Aa1!`;
const jar = new Map<string, string>();

async function request(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("cookie", [...jar].map(([name, value]) => `${name}=${value}`).join("; "));
  const response = await fetch(`${BASE}${path}`, { ...init, headers, redirect: "manual" });
  for (const cookie of response.headers.getSetCookie()) {
    const [pair] = cookie.split(";");
    const at = pair.indexOf("=");
    const value = pair.slice(at + 1);
    if (value) jar.set(pair.slice(0, at), value);
    else jar.delete(pair.slice(0, at));
  }
  return response;
}

const decode = (value: string) => value.replaceAll("&quot;", '"').replaceAll("&amp;", "&");

/** Posts a page's first form the way a browser without JavaScript would. */
async function submit(path: string, fields: Record<string, string>) {
  const html = await (await request(path)).text();
  const form = html.match(/<form[\s\S]*?<\/form>/)?.[0];
  if (!form) throw new Error(`No form on ${path}`);
  const body = new FormData();
  for (const [input] of form.matchAll(/<input type="hidden"[^>]*>/g)) {
    const name = input.match(/name="([^"]*)"/)?.[1];
    if (name) body.set(decode(name), decode(input.match(/value="([^"]*)"/)?.[1] ?? ""));
  }
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return request(path, { method: "POST", body, headers: { origin: BASE } });
}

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
    const response = await submit("/register", { displayName: "E2E Person", email, password });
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
    await submit("/dashboard", {});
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
