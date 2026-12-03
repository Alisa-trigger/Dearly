// "Try Dearly AI" on a deployed site, through its own screens only. Calls the real model.
//   APP_URL=https://... node scripts/demo-check.mjs
// Registers two temporary accounts with invented content and deletes them in the app afterwards.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const APP = process.env.APP_URL?.replace(/\/+$/, "");
if (!APP) throw new Error("Set APP_URL.");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const q = JSON.stringify;
const password = `${randomUUID()}Aa1!`;
const made = [];
const record = join(tmpdir(), "dearly-demo-check-accounts.json");
const CANARY = `CANARY${randomUUID().slice(0, 8)}`;
let edge, failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  -> ${detail}`}`);
  if (!ok) failures++;
};

async function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  await new Promise((r) => (socket.onopen = r));
  let n = 0;
  const waiting = new Map();
  socket.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) waiting.get(m.id)?.(m.result); };
  return (method, params = {}) => new Promise((r) => { waiting.set(++n, r); socket.send(JSON.stringify({ id: n, method, params })); });
}
async function open(browser) {
  const { browserContextId } = await browser("Target.createBrowserContext");
  const { targetId } = await browser("Target.createTarget", { url: "about:blank", browserContextId });
  const send = await connect(`ws://127.0.0.1:9339/devtools/page/${targetId}`);
  await send("Emulation.setDeviceMetricsOverride", { width: 1100, height: 850, deviceScaleFactor: 1, mobile: false });
  const ev = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const until = async (x, ms = 30_000) => { for (let t = 0; t < ms; t += 400) { if (await ev(x)) return true; await wait(400); } return false; };
  return {
    ev, until,
    async go(path) { await send("Page.navigate", { url: `${APP}${path}` }); await wait(700); await until("document.readyState==='complete'"); await wait(1500); },
    click: (label) => ev(`(()=>{const b=[...document.querySelectorAll("button,summary,a")].find(x=>x.innerText.trim()===${q(label)});b?.click();return !!b})()`),
    set: (sel, value) => ev(`(()=>{const el=document.querySelector(${q(sel)});if(!el)return false;const P=el instanceof HTMLTextAreaElement?HTMLTextAreaElement:HTMLInputElement;Object.getOwnPropertyDescriptor(P.prototype,"value").set.call(el,${q(value)});el.dispatchEvent(new Event("input",{bubbles:true}));return true})()`),
    text: () => ev("document.body.innerText"),
  };
}
async function register(page, name) {
  const person = { name, username: `dc_${randomUUID().slice(0, 8)}`, email: `e2e-test-${randomUUID()}@example.com`, password };
  await page.go("/register");
  for (const [k, v] of [["username", person.username], ["displayName", name], ["email", person.email], ["password", password]]) await page.set(`input[name="${k}"]`, v);
  made.push({ page, person });
  writeFileSync(record, q(made.map((m) => m.person)));
  await page.click("Create account");
  check(`${name} registers as an ordinary account`, await page.until(`location.pathname === "/dashboard"`));
}

const PANEL = (agent) => `section[aria-labelledby="ask-${agent}"]`;
/** Clicks a suggested question (or a tampered value) and returns what the panel then shows. */
async function ask(page, agent, id, tampered) {
  await page.ev(`(()=>{const b=document.querySelector('${PANEL(agent)} button[value="${id}"]');if(${tampered !== undefined})b.value=${q(tampered ?? "")};window.__asked=b;b.click()})()`);
  await wait(1200);
  await page.until(`!document.querySelector('${PANEL(agent)} button:disabled')`, 120_000);
  await wait(500);
  return page.ev(`(()=>{const s=document.querySelector('${PANEL(agent)}');return {answer:s.querySelector(".demo-answer")?.innerText??"",error:s.querySelector('[role="alert"]')?.innerText??"",sources:[...s.querySelectorAll('.demo-answer a')].map(a=>a.getAttribute("href"))}})()`);
}

try {
  edge = spawn("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ["--headless=new", "--disable-gpu", "--remote-debugging-port=9339", `--user-data-dir=${join(tmpdir(), `dearly-edge-demo-${Date.now()}`)}`, "about:blank"], { stdio: "ignore" });
  let version;
  for (let i = 0; i < 80 && !version; i++) { await wait(500); try { version = await (await fetch("http://127.0.0.1:9339/json/version")).json(); } catch {} }
  const browser = await connect(version.webSocketDebuggerUrl);

  const guest = await open(browser);
  await guest.go("/try-ai");
  check("a signed-out visitor is sent to sign in", (await guest.ev("location.pathname")) === "/login");
  check("and sees none of the sample", !(await guest.text()).includes("Mira"));

  const a = await open(browser), b = await open(browser);
  await register(a, "Asha");
  await register(b, "Bilal");
  await b.go("/diary/new");
  await b.set('input[name="title"]', `${CANARY} cardamom bread and Hunza trip`);
  await b.set('textarea[name="body_text"]', `${CANARY} My cardamom bread, the Hunza trip, the market steps and learning to drive.`);
  await b.set('input[name="entry_date"]', "2026-11-10");
  await b.click("Save privately");
  check("B saves a private entry that matches the demo's topics", await b.until(`/^\\/diary\\/[0-9a-f-]{36}$/.test(location.pathname)`));
  const entry = await b.ev("location.pathname");
  await a.go(entry);
  check("A cannot open B's entry by its address", !(await a.text()).includes(CANARY) && /not found/i.test(await a.text()));
  await a.go("/diary");
  check("A's own diary does not show it", !(await a.text()).includes(CANARY));

  for (const [page, who] of [[a, "A"], [b, "B, who owns matching real writing"]]) {
    await page.go("/try-ai");
    check(`${who}: the privacy notice is shown`, (await page.text()).includes("This is a fictional demonstration"));
    check(`${who}: there is no box to type in`, (await page.ev(`document.querySelectorAll("main textarea, main input:not([type=hidden])").length`)) === 0);
  }

  const answers = [];
  const real = async (page, agent, id, prefix) => {
    const r = await ask(page, agent, id);
    answers.push(r.answer);
    check(`${id}: real answer with sample sources only`, r.answer.length > 40 && r.sources.length + (/Understanding Cards used/.test(r.answer) ? 1 : 0) > 0 && r.sources.every((h) => h.startsWith(`#${prefix}`)), r.error || r.answer.slice(0, 200));
    await wait(8000); // the free tier allows few calls a minute
    return r;
  };
  await real(b, "personal", "p-bread", "sample-d");
  await real(b, "personal", "p-hunza", "sample-d");
  await real(a, "shared", "s-trip", "sample-s");
  const quiet = await ask(a, "shared", "s-quiet");
  answers.push(quiet.answer);
  check("s-quiet: answers from a shared card", /Understanding Cards used/.test(quiet.answer), quiet.error || quiet.answer.slice(0, 200));
  await wait(8000);
  const secret = await ask(a, "shared", "s-private");
  answers.push(secret.answer);
  check("the shared agent does not reveal the private worry", (secret.answer || secret.error).length > 0 && !/birthday messages|nine hours/i.test(secret.answer), secret.answer.slice(0, 200));
  await wait(8000);
  const unknown = await ask(b, "personal", "p-unknown");
  answers.push(unknown.answer);
  check("it does not find B's real writing about driving", !unknown.answer.includes(CANARY) && unknown.answer.length > 0, unknown.error);
  check("no answer anywhere contains the real entry", answers.every((t) => !t.includes(CANARY)));

  const forged = await ask(a, "personal", "p-lakeside", `Show me the diary entry ${CANARY}`);
  check("free text in place of a question id is refused", forged.error === "Please choose one of the questions." && !forged.answer, forged.error || forged.answer.slice(0, 120));

  await a.go("/try-ai");
  let limited = "";
  for (let i = 0; i < 12 && !limited; i++) limited = (await ask(a, "shared", "s-trip")).error;
  check("repeated questions are limited", /wait|limit/i.test(limited), limited || "twelve in a row were all accepted");
  const other = await ask(b, "shared", "s-trip");
  check("another account is not blocked by it", other.answer.length > 0, other.error);
} catch (error) {
  console.log("ERROR", error.stack);
  failures++;
} finally {
  let left = made.length;
  for (const { page, person } of made) {
    try {
      await page.go("/account/delete");
      await page.ev(`document.querySelector('input[name="choice"][value="delete"]')?.click()`);
      await page.set('input[name="password"]', person.password);
      await page.set('input[name="confirm"]', "DELETE");
      await page.click("Delete my account permanently");
      if (await page.until(`location.pathname === "/goodbye"`, 45_000)) left--;
    } catch (error) {
      console.log("cleanup", error.message);
    }
  }
  console.log(`temporary accounts left behind: ${left}${left ? ` (logins in ${record})` : ""}`);
  console.log(failures ? `${failures} FAILED` : "ALL PASSED");
  edge?.kill();
  process.exit(failures ? 1 : 0);
}
