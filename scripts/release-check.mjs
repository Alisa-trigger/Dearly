// Release check of a deployed site: companion behaviour, mobile creator, photo access, registration.
//   APP_URL=https://... node --env-file=.env.local scripts/staging-check.mjs
// Temporary accounts only; removes what it creates. Calls no AI except to confirm a refusal.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const APP = process.env.APP_URL?.replace(/\/+$/, "");
if (!APP) throw new Error("Set APP_URL.");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, options);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const people = [];
const problems = [];
let edge, failures = 0;

const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  -> ${detail}`}`);
  if (!ok) failures++;
};

/** Test accounts that may use the free AI tier on staging (AI_SYNTHETIC_USERNAMES on Vercel). */
const TEST_NAMES = { Amna: "synthetic_amna", Sara: "synthetic_sara" };

// A leftover test account from an interrupted run would own the name; remove only test accounts.
async function clearLeftovers() {
  for (const username of Object.values(TEST_NAMES)) {
    const { data } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
    if (!data) continue;
    const user = (await admin.auth.admin.getUserById(data.id)).data.user;
    if (!/^e2e-test-/.test(user?.email ?? "")) throw new Error(`@${username} belongs to a real account; not touching it`);
    await admin.auth.admin.deleteUser(data.id);
  }
}

async function account(label) {
  const email = `e2e-test-${randomUUID()}@example.com`, password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: label } });
  if (created.error) throw created.error;
  const person = { label, email, password, id: created.data.user.id, username: TEST_NAMES[label] ?? `st_${randomUUID().replaceAll("-", "").slice(0, 10)}` };
  people.push(person);
  const client = createClient(url, key, options);
  await client.auth.signInWithPassword({ email, password });
  await client.rpc("set_username", { p_username: person.username });
  person.client = client;
  return person;
}

async function cleanup() {
  edge?.kill();
  for (const person of people) {
    const spaces = await admin.from("shared_space_members").select("space_id").eq("user_id", person.id).eq("role", "owner");
    for (const row of spaces.data ?? []) await admin.from("shared_spaces").delete().eq("id", row.space_id);
  }
  for (const person of people) {
    const { error } = await admin.auth.admin.deleteUser(person.id);
    if (error) console.log(`CLEANUP FAILED for a temporary account: ${error.message}`);
  }
  console.log(`temporary accounts removed: ${people.length}`);
}
const watchdog = setTimeout(async () => { console.log("FAIL  timed out"); await cleanup(); process.exit(2); }, 1_200_000);

async function connect(wsUrl, onEvent) {
  const socket = new WebSocket(wsUrl);
  await new Promise((r) => (socket.onopen = r));
  let n = 0;
  const waiting = new Map();
  socket.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) waiting.get(m.id)?.(m.result); else onEvent?.(m); };
  return (method, params = {}) => new Promise((r) => { waiting.set(++n, r); socket.send(JSON.stringify({ id: n, method, params })); });
}

async function openBrowser(browser, who) {
  const { browserContextId } = await browser("Target.createBrowserContext");
  const { targetId } = await browser("Target.createTarget", { url: "about:blank", browserContextId });
  const note = (text) => problems.push(`[${who}] ${text}`.slice(0, 260));
  const send = await connect(`ws://127.0.0.1:9337/devtools/page/${targetId}`, ({ method, params }) => {
    if (method === "Runtime.exceptionThrown") note(`exception: ${params.exceptionDetails.exception?.description ?? params.exceptionDetails.text}`);
    if (method === "Runtime.consoleAPICalled" && params.type === "error") note(`console: ${params.args.map((a) => a.value ?? a.description).join(" ")}`);
    if (method === "Network.responseReceived" && params.response.status >= 400) note(`HTTP ${params.response.status} ${params.response.url.split("?")[0]}`);
  });
  await send("Runtime.enable");
  await send("Network.enable");
  const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const until = async (expression, ms = 25_000) => {
    for (let t = 0; t < ms; t += 400) { if (await evaluate(expression)) return true; await wait(400); }
    return false;
  };
  const size = (width, height, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  await size(1100, 800);
  const q = JSON.stringify;
  return {
    send, evaluate, until, size,
    async go(path) {
      await send("Page.navigate", { url: `${APP}${path}` });
      await wait(600);
      await until("document.readyState === 'complete'", 30_000);
      await wait(1200); // let the page become interactive
    },
    path: () => evaluate("location.pathname"),
    at: (path, ms) => until(`location.pathname === ${q(path)}`, ms),
    has: (text, ms) => until(`document.body.innerText.toLowerCase().includes(${q(text.toLowerCase())})`, ms),
    click: (label) => evaluate(`(() => { const b = [...document.querySelectorAll("button, summary, a")].find(x => x.innerText.trim() === ${q(label)}); b?.click(); return !!b; })()`),
    async fill(selector, text) {
      const found = await until(`(() => { const e = document.querySelector(${q(selector)}); if (!e) return false; e.focus(); e.select?.(); return true; })()`);
      if (found) await send("Input.insertText", { text });
      return found;
    },
    // Sets a field the way a person would, for inputs that typing cannot fill (date, select).
    setField: (selector, value) => evaluate(`(() => {
      const el = document.querySelector(${q(selector)}); if (!el) return false;
      const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, ${q(value)});
      el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
      return true; })()`),
    async shot(name) {
      writeFileSync(join(tmpdir(), `staging-${name}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    },
  };
}

async function signIn(page, person) {
  await page.go("/login");
  await page.fill('input[name="email"]', person.email);
  await page.fill('input[name="password"]', person.password);
  await page.click("Sign in");
  return page.at("/dashboard", 30_000);
}


// The companion says one of these (from voice.ts) for a given tone and moment.
const SAYS = {
  playful: { writing: ["Ooh, a blank page! Fun!", "I'll cheer from this corner."], saved: ["Saved! Yay!", "A new memory! Hooray!"], lane: ["Memory lane! Let's go!", "Race you to last spring!"], shared: ["A shared book! Fun!", "Two pages, two friends."] },
  quiet: { writing: ["...I'm here.", "I'll be quiet."], saved: ["Saved.", "...kept."], lane: ["...I'll walk with you.", "Quietly, now."] },
};
const bubble = (page) => page.evaluate(`document.querySelector(".companion-bubble")?.innerText ?? ""`);
const said = async (page, ms = 8000) => { await page.until(`!!document.querySelector(".companion-bubble")`, ms); return bubble(page); };
const hasAny = (text, list) => list.some((l) => text.includes(l));
const noBubble = async (page, ms = 3500) => { await wait(ms); return (await bubble(page)) === ""; };
const resetPace = (page) => page.evaluate(`sessionStorage.setItem("dearly:companion-pace", JSON.stringify({ lastAt: 0, said: 1, moments: {} })); true`);
const fixRandom = async (page, value) => { await page.send("Page.enable"); await page.send("Page.addScriptToEvaluateOnNewDocument", { source: `Math.random = () => ${value};` }); };
const companionRow = async (who, traits, species = "kitten") =>
  who.client.rpc("save_companion", { p_name: `${who.label}pal`, p_species: species, p_config: { body: "round", colors: { body: "#f4c28f", outline: "#7a3b1d", cheeks: "#f2a7a7", accent: "#f28c28" }, ears: "pointy", tail: "long", wings: "none", marking: "none", eyes: "dot", hat: "none", glasses: "none", neck: "none", traits } });

try {
  const settings = await (await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })).json();
  console.log(`      registration is ${settings.disable_signup === false ? "OPEN" : "closed"} at Supabase`);
  edge = spawn("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=9337", `--user-data-dir=${join(tmpdir(), `dearly-edge-release-${Date.now()}`)}`, "about:blank"], { stdio: "ignore" });
  let version;
  for (let i = 0; i < 80 && !version; i++) { await wait(500); try { version = await (await fetch("http://127.0.0.1:9337/json/version")).json(); } catch {} }
  const browser = await connect(version.webSocketDebuggerUrl);

  // ---------- A. The companion behaves, and differently for different personalities
  const pax = await account("Pax"), quin = await account("Quin");
  await companionRow(pax, { personality: "playful", communication: "talkative", energy: "energetic" });
  await companionRow(quin, { personality: "quiet", communication: "reserved", energy: "sleepy" });
  const p = await openBrowser(browser, "Pax"); await fixRandom(p, 0.05); await signIn(p, pax);
  const q = await openBrowser(browser, "Quin"); await fixRandom(q, 0.05); await signIn(q, quin);

  await resetPace(p);
  await p.go("/diary/new");
  const writingLine = await said(p);
  check("playful companion speaks when you start writing, in its own voice", hasAny(writingLine, SAYS.playful.writing), `said "${writingLine}"`);
  check("it sits larger beside the page while writing", (await p.evaluate(`document.querySelector(".companion-body svg")?.getAttribute("width")`)) === "104");
  await p.fill('input[name="title"]', "Companion test");
  await p.fill('textarea[name="body_text"]', "Writing something to see how it reacts.");
  await p.click("Save privately");
  check("saving the entry lands on it", await p.until(`/^\\/diary\\/[0-9a-f-]{36}$/.test(location.pathname)`, 30_000));
  check("it stays quiet right after it just spoke (not every action gets a line)", await noBubble(p));
  const entryUrl = await p.evaluate(`location.pathname`);
  await resetPace(p);
  await p.go(`${entryUrl}?saved=1`);
  const savedLine = await said(p);
  check("when a memory is saved, it reacts in its own voice", hasAny(savedLine, SAYS.playful.saved), `said "${savedLine}" at ${await p.evaluate("location.pathname + location.search")} pace ${await p.evaluate('sessionStorage.getItem("dearly:companion-pace")')}`);
  await resetPace(p);
  await p.go(entryUrl);
  check("revisiting an old entry does not make it talk", await noBubble(p));
  await resetPace(p);
  await p.go("/memory-lane");
  const laneLine = await said(p);
  check("in Memory Lane it accompanies you", hasAny(laneLine, SAYS.playful.lane), laneLine);

  await resetPace(q);
  await q.go("/diary/new");
  const quietLine = await said(q);
  check("a quiet companion speaks differently", hasAny(quietLine, SAYS.quiet.writing) && !hasAny(quietLine, SAYS.playful.writing), `said "${quietLine}"`);
  const q2 = await openBrowser(browser, "Quin-silent"); await fixRandom(q2, 0.6); await signIn(q2, quin);
  await q2.go("/diary/new");
  check("a reserved companion often says nothing at all", await noBubble(q2, 4500), `said "${await bubble(q2)}" and Math.random is ${await q2.evaluate("Math.random()")}`);
  check("(harness) the fixed random value is really in effect", (await q2.evaluate("Math.random()")) === 0.6);
  const quietExpr = await q2.evaluate(`!!document.querySelector(".companion-body svg")`);
  check("it is still there, just silent", quietExpr);

  // Upcoming events: counts only, never titles, and not on shared pages
  const todayKarachi = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
  const tomorrowKarachi = new Date(Date.parse(`${todayKarachi}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  for (const [title, day] of [["Secret exam title", todayKarachi], ["Secret dinner title", tomorrowKarachi]]) {
    await pax.client.rpc("save_event", { p_id: null, p_space: null, p_title: title, p_description: "", p_location: "", p_category: "plan", p_date: day, p_time: null, p_timezone: "Asia/Karachi", p_repeat: "none", p_basis: "explicit" });
  }
  await p.go("/dashboard");
  await resetPace(p);
  await p.go("/dashboard");
  const soonLine = await said(p);
  check("an upcoming event is acknowledged with counts", /1 thing today and 1 thing tomorrow/.test(soonLine), soonLine);
  check("and never reveals an event's title", !/secret/i.test(soonLine));
  await resetPace(p);
  await p.go("/our-diary");
  const sharedLine = await said(p).catch(() => "");
  check("on shared pages it announces nothing private", !/thing today|secret/i.test(sharedLine) && (sharedLine === "" || hasAny(sharedLine, SAYS.playful.shared)), sharedLine);

  // Rest, wake, reduced motion, quiet mode
  await p.go("/dashboard");
  const zzzBefore = await p.evaluate(`!!document.querySelector(".creature-zzz")`);
  console.log("      waiting 100 s idle to see it rest...");
  await wait(100_000);
  check("after a while without you, it rests", !zzzBefore && (await p.evaluate(`!!document.querySelector(".creature-zzz")`)));
  await p.evaluate(`window.dispatchEvent(new Event("pointerdown")); true`);
  check("it wakes when you come back", await p.until(`!document.querySelector(".creature-zzz")`, 5000));
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await p.go("/dashboard");
  check("with reduced motion it does not animate", (await p.evaluate(`getComputedStyle(document.querySelector(".creature-svg .creature-bob")).animationName`)) === "none");
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await p.go("/dashboard");
  check("normally it does animate", (await p.evaluate(`getComputedStyle(document.querySelector(".creature-svg .creature-bob")).animationName`)) === "creature-bob");
  await p.evaluate(`document.querySelector(".companion-body").click()`);
  await p.click("Quiet mode");
  check("quiet mode puts it to rest", await p.until(`!!document.querySelector(".creature-zzz")`, 5000));
  await resetPace(p);
  await p.go("/diary/new");
  check("and it stays silent on later pages", await noBubble(p, 4000));
  check("the menu offers to change its look and let it speak again", await (async () => { await p.evaluate(`document.querySelector(".companion-body").click()`); return (await p.has("Let it speak again")) && (await p.has("Change its look or personality")); })());

  // ---------- B. The creator on a phone: create, save, edit, unlock, reset
  const mia = await account("Mia");
  const m = await openBrowser(browser, "Mia-phone"); await signIn(m, mia);
  await m.size(390, 800, true);
  await m.go("/companion/creator");
  const sideways = async () => (await m.evaluate("document.documentElement.scrollWidth - window.innerWidth")) <= 0;
  check("the creator fits a phone", await sideways());
  const tap = (label) => m.evaluate(`[...document.querySelectorAll("button")].find(b => b.innerText.trim().startsWith(${JSON.stringify(label)}))?.click()`);
  await tap("Bunny");
  await tap("Colours");
  await m.evaluate(`document.querySelector('[role="radiogroup"][aria-label="body"] button:nth-child(6)').click()`);
  await tap("Accessories");
  check("an accessory that must be earned is locked, and says how", await m.evaluate(`(() => { const b = [...document.querySelectorAll('[role="radio"]')].find(x => x.innerText.includes("Crown")); return !!b && b.disabled && /10 diary entries/.test(b.title); })()`));
  await tap("Name");
  await m.fill('input[maxlength="24"]', "Mimi");
  await tap("Meet your companion");
  check("saving on a phone works", await m.has("Saved. Your companion will be there", 30_000));
  check("the saved page fits a phone", await sideways());
  const row1 = (await admin.from("companion_profiles").select("name, species, config").eq("owner_id", mia.id).single()).data;
  check("it saved as a Bunny called Mimi with the chosen colour", row1?.name === "Mimi" && row1?.species === "bunny" && row1?.config?.colors?.body === "#bcd7f2", JSON.stringify(row1?.config?.colors));
  await m.go("/companion/creator");
  check("coming back restores the exact companion", (await m.evaluate(`document.querySelector("form p.text-lg")?.innerText`)) === "Mimi");
  await tap("Name");
  await m.fill('input[maxlength="24"]', "Mimi Two");
  await tap("Parts");
  await m.evaluate(`[...document.querySelectorAll('[role="radiogroup"][aria-label="Wings"] button')].find(b => b.innerText.trim() === "Big")?.click()`);
  await tap("Save changes");
  await m.has("Saved. Your companion will be there", 30_000);
  const row2 = (await admin.from("companion_profiles").select("name, config").eq("owner_id", mia.id).single()).data;
  check("editing changes the saved companion", row2?.name === "Mimi Two" && row2?.config?.wings === "big");
  for (let i = 0; i < 10; i++) await mia.client.from("diary_entries").insert({ title: `E${i}`, body_text: "x" });
  await m.go("/companion/creator");
  await tap("Accessories");
  check("writing ten entries unlocks the crown", await m.evaluate(`(() => { const b = [...document.querySelectorAll('[role="radio"]')].find(x => x.innerText.includes("Crown")); return !!b && !b.disabled; })()`));
  await m.evaluate(`[...document.querySelectorAll('[role="radio"]')].find(x => x.innerText.includes("Crown")).click()`);
  await tap("Save changes");
  await m.has("Saved. Your companion will be there", 30_000);
  check("the crown is saved", (await admin.from("companion_profiles").select("config").eq("owner_id", mia.id).single()).data?.config?.hat === "crown");
  await m.go("/companion/creator");
  await m.click("Start over");
  await m.click("Remove my companion");
  check("resetting removes it", (await m.has("Your companion was removed", 30_000)) && ((await admin.from("companion_profiles").select("owner_id").eq("owner_id", mia.id)).data ?? []).length === 0);

  // ---------- C. Photos: another account cannot see or reach them
  const ann = await account("Ann"), ben = await account("Ben");
  const a2 = await openBrowser(browser, "Ann"), b2 = await openBrowser(browser, "Ben");
  await signIn(a2, ann); await signIn(b2, ben);
  const annEntry = (await ann.client.from("diary_entries").insert({ title: "Ann private", body_text: "x" }).select("id").single()).data.id;
  await a2.go(`/diary/${annEntry}`);
  await a2.evaluate(`(async () => { const c = document.createElement("canvas"); c.width = 200; c.height = 150; c.getContext("2d").fillRect(0, 0, 200, 150);
    const blob = await new Promise((r) => c.toBlob(r, "image/png")); const dt = new DataTransfer(); dt.items.add(new File([blob], "x.png", { type: "image/png" }));
    document.querySelector('input[type="file"]').files = dt.files; return true; })()`);
  await a2.click("Add photo");
  check("Ann adds a photo", await a2.until(`!!document.querySelector(".polaroid img")`, 40_000));
  const src = await a2.evaluate(`document.querySelector(".polaroid img").src`);
  await b2.go(`/diary/${annEntry}`);
  check("Ben cannot open Ann's entry", (await b2.evaluate(`document.body.innerText`)).toLowerCase().includes("not found") || !(await b2.has("Ann private", 1500)));
  check("and sees none of her photos", (await b2.evaluate(`document.querySelectorAll(".polaroid img").length`)) === 0);
  const path = (await admin.from("diary_media").select("storage_path").eq("owner_id", ann.id).single()).data.storage_path;
  const benToken = (await ben.client.auth.getSession()).data.session.access_token;
  const bare = (await fetch(`${url}/storage/v1/object/authenticated/diary-media/${path}`, { headers: { apikey: key, authorization: `Bearer ${benToken}` } })).status;
  check("Ben cannot fetch the file by its path with his own signed-in token", bare >= 400, String(bare));
  const annToken = (await ann.client.auth.getSession()).data.session.access_token;
  check("while Ann can, with hers", (await fetch(`${url}/storage/v1/object/authenticated/diary-media/${path}`, { headers: { apikey: key, authorization: `Bearer ${annToken}` } })).status === 200);
  check("a photo link is a temporary link: it does work for whoever holds it", (await b2.evaluate(`fetch(${JSON.stringify(src)}).then(r => r.status)`)) === 200);

  // ---------- D. Memory Lane on desktop and phone, with milestones and photos on the entry
  const lane = await openBrowser(browser, "Lane");
  await signIn(lane, ann);
  await ann.client.rpc("save_event", { p_id: null, p_space: null, p_title: "Moved to Lahore", p_description: "", p_location: "", p_category: "milestone", p_date: `${todayKarachi.slice(0, 4)}-01-15`, p_time: null, p_timezone: "Asia/Karachi", p_repeat: "none", p_basis: "explicit" });
  await lane.go("/memory-lane");
  check("Memory Lane (desktop) shows entries and milestones in order", (await lane.has("Ann private")) && (await lane.has("Moved to Lahore")));
  check("Memory Lane (desktop) marks milestones and private entries", (await lane.evaluate(`document.querySelectorAll(".lane-milestone").length`)) === 1 && (await lane.evaluate(`document.querySelectorAll(".lane-entry .tag").length`)) >= 1);
  const prev = `${Number(todayKarachi.slice(0, 4)) - 1}`;
  await lane.go(`/memory-lane?year=${prev}`);
  check("another year shows its own empty state", await lane.has(`Nothing in ${prev} yet`));
  await lane.size(390, 800, true);
  await lane.go("/memory-lane");
  check("Memory Lane (phone) fits the screen", (await lane.evaluate("document.documentElement.scrollWidth - window.innerWidth")) <= 0);
  await lane.go(`/memory-lane?year=1850`);
  check("a nonsense year falls back to this year", !(await lane.has("Nothing in 1850", 1500)));

  // ---------- E. Open registration cannot reach the AI
  if (settings.disable_signup === false) {
    const rex = await openBrowser(browser, "Rex");
    await rex.go("/register");
    const email = `e2e-test-${randomUUID()}@example.com`;
    await rex.fill('input[name="username"]', "rex_newcomer"); await rex.fill('input[name="displayName"]', "Rex");
    await rex.fill('input[name="email"]', email); await rex.fill('input[name="password"]', "a-long-password-1A!");
    await rex.click("Create account");
    check("someone who signs up through the page gets an account at once", await rex.at("/dashboard", 30_000));
    const made = (await admin.auth.admin.listUsers({ perPage: 200 })).data.users.find((u) => u.email === email);
    if (made) people.push({ id: made.id, label: "Rex" });
    await rex.go("/companion");
    await rex.evaluate(`document.querySelector('input[name="understood"]')?.click()`);
    await rex.click("Turn my companion on");
    await rex.until(`!!document.querySelector('textarea[name="question"]')`);
    await rex.fill('textarea[name="question"]', "What did I write?");
    await rex.click("Ask");
    check("a new self-registered account is refused by the AI and told nothing was sent", await rex.has("AI is in test mode and only works with designated test accounts. Nothing was sent.", 30_000));
  }
} catch (error) {
  check(`script error: ${error.message}`, false);
} finally {
  clearTimeout(watchdog);
  await cleanup();
}
console.log(`browser problems recorded: ${problems.length}`);
for (const line of [...new Set(problems)].slice(0, 25)) console.log(`  ${line}`);
console.log(`failures: ${failures}`);
process.exit(failures ? 1 : 0);
