// Two real accounts in two separate browser profiles writing in one book.
// Needs a build and the Supabase development project. Temporary accounts are deleted.
//   pnpm test:book            (screenshots go to the temp folder)
// Set APP_URL to test a deployed site instead of starting a local one.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const APP = (process.env.APP_URL || "http://localhost:3200").replace(/\/+$/, "");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ids = [];
let space, app, edge, failures = 0;

const check = (name, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failures++;
};
async function cleanup() {
  edge?.kill();
  app?.kill();
  if (space) await admin.from("shared_spaces").delete().eq("id", space);
  for (const id of ids) await admin.auth.admin.deleteUser(id);
}
const watchdog = setTimeout(async () => { console.log("FAIL  timed out"); await cleanup(); process.exit(2); }, 420_000);

async function account(displayName) {
  const email = `e2e-test-${randomUUID()}@example.com`, password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: displayName } });
  if (created.error) throw created.error;
  ids.push(created.data.user.id);
  const jar = new Map();
  const client = createServerClient(url, key, { cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: (l) => l.forEach((c) => jar.set(c.name, c.value)) } });
  await client.auth.signInWithPassword({ email, password });
  const username = `bk_${randomUUID().replaceAll("-", "").slice(0, 10)}`;
  await client.rpc("set_username", { p_username: username });
  return { client, jar, username };
}

async function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  await new Promise((r) => (socket.onopen = r));
  let n = 0;
  const waiting = new Map();
  socket.onmessage = (e) => { const m = JSON.parse(e.data); waiting.get(m.id)?.(m.result); };
  return (method, params = {}) => new Promise((r) => { waiting.set(++n, r); socket.send(JSON.stringify({ id: n, method, params })); });
}

try {
  const amna = await account("Amna");
  const sara = await account("Sara");
  space = (await amna.client.rpc("create_space", { p_name: "Me and Sara" })).data;
  await amna.client.rpc("send_invitation", { p_space: space, p_username: sara.username });
  const invite = (await sara.client.rpc("list_my_invitations")).data[0];
  await sara.client.rpc("respond_invitation", { p_invitation: invite.id, p_accept: true });

  if (!process.env.APP_URL) app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3200"], { env: { ...process.env, NODE_ENV: "production" }, stdio: "ignore" });
  for (let i = 0; i < 60; i++) { try { await fetch(`${APP}/login`); break; } catch { await wait(500); } }
  edge = spawn("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=9336", `--user-data-dir=${join(tmpdir(), `dearly-edge-book-${Date.now()}`)}`, "about:blank"], { stdio: "ignore" });
  let version;
  for (let i = 0; i < 80 && !version; i++) { await wait(500); try { version = await (await fetch("http://127.0.0.1:9336/json/version")).json(); } catch {} }
  const browser = await connect(version.webSocketDebuggerUrl);

  async function openAs(person) {
    const { browserContextId } = await browser("Target.createBrowserContext");
    const { targetId } = await browser("Target.createTarget", { url: "about:blank", browserContextId });
    const send = await connect(`ws://127.0.0.1:9336/devtools/page/${targetId}`);
    await send("Network.enable");
    for (const [name, value] of person.jar) await send("Network.setCookie", { name, value, url: APP, path: "/" });
    const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
    const size = (width, height, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    await size(1100, 800);
    const until = async (expression, ms = 20_000) => {
      for (let t = 0; t < ms; t += 300) { if (await evaluate(expression)) return true; await wait(300); }
      return false;
    };
    return {
      send, evaluate, until, size,
      go: (path) => send("Page.navigate", { url: `${APP}${path}` }),
      click: (label) => evaluate(`(() => { const b = [...document.querySelectorAll("button")].find(x => x.innerText.trim() === ${JSON.stringify(label)}); b?.click(); return !!b; })()`),
      async type(text) {
        await evaluate(`(() => { const t = document.querySelector('textarea[aria-label="Your page"]'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); return true; })()`);
        for (const character of text) await send("Input.insertText", { text: character });
      },
      mine: () => evaluate(`document.querySelector('textarea[aria-label="Your page"]')?.value ?? ""`),
      sees: (text, ms) => until(`document.querySelector('[data-testid="their-page"]')?.innerText.includes(${JSON.stringify(text)}) ?? false`, ms),
      theirStatus: (text, ms) => until(`document.querySelector('[data-testid="their-page"] [data-testid="status"]')?.innerText.includes(${JSON.stringify(text)}) ?? false`, ms),
      myStatus: (text, ms) => until(`document.querySelector('[data-testid="my-page"] [data-testid="status"]')?.innerText.includes(${JSON.stringify(text)}) ?? false`, ms),
      // Some labels are shown in capitals, so compare without case.
      has: (text, ms) => until(`document.body.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`, ms),
      async shot(name) {
        const height = await evaluate("document.documentElement.scrollHeight");
        const width = await evaluate("window.innerWidth");
        await size(width, height, width < 500);
        await wait(500);
        writeFileSync(join(tmpdir(), `book-${name}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
        await size(width, 800, width < 500);
      },
    };
  }

  const a = await openAs(amna);
  const s = await openAs(sara);
  await a.go(`/our-diary/${space}`);
  check("the book opens", await a.has("Start today's page", 60_000));
  await a.click("Start today's page");
  check("a spread starts with the writer's own page", await a.until(`!!document.querySelector('textarea[aria-label="Your page"]:not(:disabled)')`));
  await s.go(`/our-diary/${space}`);
  check("the second person sees the same spread", await s.until(`!!document.querySelector('textarea[aria-label="Your page"]:not(:disabled)')`, 60_000));

  await a.type("We went to Monal.");
  check("Sara sees Amna's words appear", await s.sees("We went to Monal."));
  await Promise.all([a.type(" It rained."), s.type("I had already guessed.")]);
  check("both write at the same time: Sara receives", await s.sees("We went to Monal. It rained."));
  check("both write at the same time: Amna receives", await a.sees("I had already guessed."));
  check("neither page lost words", (await a.mine()) === "We went to Monal. It rained." && (await s.mine()) === "I had already guessed.");
  await a.type(" And");
  check("writing indicator appears for the other person", await s.theirStatus("Writing now", 10_000));
  check("presence shows the other person is here", await a.theirStatus("Here now", 20_000));
  check("autosave reports Saved", await a.myStatus("Saved"));
  check("only one writable page each", (await a.evaluate(`document.querySelectorAll("textarea").length`)) === 1);

  await a.click("Pause live");
  check("Sara is told Amna paused", await s.theirStatus("paused live writing"));
  await a.type(" SECRET-DRAFT");
  check("Amna sees the draft is private", await a.myStatus("only you can see it"));
  check("the draft does not reach Sara", !(await s.sees("SECRET-DRAFT", 6000)));
  await s.type(" Sara carries on.");
  check("Sara keeps writing while Amna is paused", await a.sees("Sara carries on."));
  await a.go(`/our-diary/${space}`);
  check("reload while paused keeps the draft", await a.until(`document.querySelector('textarea[aria-label="Your page"]')?.value.includes("SECRET-DRAFT") ?? false`, 40_000));
  await a.shot("desktop-paused");
  await a.click("Resume");
  check("resume publishes the draft", await s.sees("SECRET-DRAFT"));

  await a.type(" Last line.");
  await a.myStatus("Saved");
  await a.click("Add to memories");
  check("Add to memories is recorded", await a.has("Your page is in shared memories"));
  await a.type(" Edited.");
  check("editing asks to update permission", await a.has("Update memory permission"));
  await a.click("Update memory permission");
  check("permission can be given again", await a.has("Your page is in shared memories"));
  await a.click("Remove from memories");
  check("permission can be removed", await a.has("Add to memories"));

  const before = await s.mine();
  await s.go(`/our-diary/${space}`);
  check("reload keeps saved writing", await s.until(`document.querySelector('textarea[aria-label="Your page"]')?.value === ${JSON.stringify(before)}`, 40_000));
  await s.send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await s.type(" Written offline.");
  check("offline writing is reported", await s.myStatus("Offline"));
  await s.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await s.type("!");
  check("offline writing arrives after reconnecting", await a.sees("Written offline.!", 30_000));

  await a.click("Page history");
  check("history panel opens", await a.has("Earlier versions"));
  await a.shot("desktop");
  await s.size(390, 800, true);
  await wait(1500);
  check("phone layout has no sideways scrolling", (await s.evaluate("document.documentElement.scrollWidth - window.innerWidth")) <= 0);
  await s.shot("phone");
  await s.size(1100, 800);

  await amna.client.rpc("remove_member", { p_space: space, p_username: sara.username });
  check("a removed member's open book closes", await s.has("no longer have access", 20_000));
  await a.type(" After removal.");
  check("the removed member receives nothing new", !(await s.evaluate(`document.body.innerText.includes("After removal")`)));
} catch (error) {
  check(`script error: ${error.message}`, false);
} finally {
  clearTimeout(watchdog);
  await cleanup();
}
console.log(`failures: ${failures}`);
process.exit(failures ? 1 : 0);
