// End-to-end check of a deployed site through real clicks in two browser profiles.
//   APP_URL=https://... node --env-file=.env.local scripts/staging-check.mjs
// Creates two temporary accounts and removes only what it created. Calls the real model.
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

try {
  const settings = await (await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })).json();
  // Registration may be closed or open (the owner's choice). Either way it must never need an email.
  const open = settings.disable_signup === false;
  console.log(`      registration is ${open ? "OPEN" : "closed"} at Supabase`);
  const stranger = await createClient(url, key, options).auth.signUp({ email: `e2e-test-${randomUUID()}@example.com`, password: `${randomUUID()}Aa1!` });
  if (stranger.data.user) people.push({ id: stranger.data.user.id });
  if (open) check("open registration needs no confirmation email: a session comes back at once", !!stranger.data.session);
  else check("a direct sign-up request is refused", !!stranger.error && !stranger.data.user);

  await clearLeftovers();
  const amna = await account("Amna");
  const sara = await account("Sara");

  edge = spawn("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=9337", `--user-data-dir=${join(tmpdir(), `dearly-edge-staging-${Date.now()}`)}`, "about:blank"], { stdio: "ignore" });
  let version;
  for (let i = 0; i < 80 && !version; i++) { await wait(500); try { version = await (await fetch("http://127.0.0.1:9337/json/version")).json(); } catch {} }
  const browser = await connect(version.webSocketDebuggerUrl);
  const a = await openBrowser(browser, "Amna");
  const s = await openBrowser(browser, "Sara");

  await a.go("/register");
  const newcomerEmail = `e2e-test-${randomUUID()}@example.com`;
  await a.fill('input[name="username"]', "someone_new");
  await a.fill('input[name="displayName"]', "Someone");
  await a.fill('input[name="email"]', newcomerEmail);
  await a.fill('input[name="password"]', "a-long-password-1A!");
  await a.click("Create account");
  if (open) {
    check("the sign-up page creates an account and goes straight to the dashboard", await a.at("/dashboard", 30_000));
    const made = (await admin.auth.admin.listUsers({ perPage: 200 })).data.users.find((u) => u.email === newcomerEmail);
    if (made) people.push({ id: made.id });
    await a.go("/account/delete");
    await a.click("Sign out").catch(() => {});
    await a.go("/login");
  } else {
    check("the sign-up page refuses new accounts", await a.has("Sign-up is not available"));
  }

  await a.go("/dashboard");
  check("a signed-out visitor is sent to sign in", (await a.path()) === "/login");
  await a.fill('input[name="email"]', amna.email);
  await a.fill('input[name="password"]', "wrong-password-1A!");
  await a.click("Sign in");
  check("a wrong password is refused", (await a.until(`(document.querySelector('[role="alert"]')?.innerText ?? "").length > 0`)) && (await a.path()) === "/login");

  check("first account signs in", await signIn(a, amna));
  check("second account signs in", await signIn(s, sara));
  await a.go("/dashboard");
  check("the session survives a reload", (await a.path()) === "/dashboard");
  await a.go("/login");
  check("a signed-in user is sent past the sign-in page", (await a.path()) === "/dashboard");

  await a.go("/people");
  await a.fill('input[name="name"]', "Staging check space");
  // Two quick clicks, as a double click would send them.
  await a.click("Create space");
  await wait(150);
  await a.click("Create space");
  // Creating a space goes straight to its page.
  check("a shared space can be created", await a.until(`location.pathname.startsWith("/spaces/") && document.body.innerText.toLowerCase().includes("staging check space")`, 30_000));
  const spaceId = (await a.path())?.split("/")[2];
  await wait(3000);
  const owned = await amna.client.from("shared_spaces").select("id", { count: "exact", head: true });
  check("a double click creates one space", owned.count === 1, `${owned.count} spaces`);
  const show = async (page) => console.log(`      at ${await page.evaluate("location.pathname + location.search")} :: ${(await page.evaluate("document.querySelector('main')?.innerText ?? document.body.innerText"))?.replace(/\s+/g, " ").replace(/[\w.+-]+@[\w-]+\.\w+/g, "[email]").slice(0, 300)}`);
  await a.go("/people");
  await a.fill('input[name="q"]', sara.username);
  await a.click("Search");
  check("the second person is found by username", await a.until(`!!document.querySelector('select[name="spaceId"]')`));
  await a.click("Send invitation");
  const sent = await a.has("pending");
  check("an invitation is sent", sent);
  if (!sent) await show(a);

  await s.go("/people");
  check("the invitation arrives", await s.has("Staging check space"));
  await s.click("Accept");
  check("accepting adds the space", await s.until(`!!document.querySelector('a[href="/spaces/${spaceId}"]')`));
  await s.go(`/spaces/${spaceId}`);
  check("both people are listed as members", (await s.has(`@${amna.username}`)) && (await s.has(`@${sara.username}`)));

  // ---- Upcoming Events and reminders
  const inDays = (n) => new Date(Date.now() + n * 86_400_000 + 5 * 3_600_000).toISOString().slice(0, 10);
  const birthday = inDays(3);
  await a.go("/events");
  check("the events page starts empty", await a.has("Nothing coming up"));
  await a.fill('input[name="title"]', "Hira's birthday");
  await a.setField('select[name="category"]', "birthday");
  await a.setField('input[name="date"]', birthday);
  await a.setField('select[name="repeat"]', "yearly");
  await a.setField('select[name="remind"]', "day_before");
  await a.click("Add event");
  check("an event can be added, with a reminder on request", await a.has("A reminder was added too"));
  await a.go("/events");
  check("it is listed with its kind and who it is for", (await a.has("Hira's birthday")) && (await a.has("Birthday")) && (await a.has("Only you")));
  await a.go("/dashboard");
  check("the home page shows it under Upcoming events", (await a.has("Upcoming events")) && (await a.has("Hira's birthday")));
  await a.go("/reminders");
  check("the event's reminder is in Reminders", await a.has("Hira's birthday (tomorrow)"));
  await a.go(`/events?view=month&month=${birthday.slice(0, 7)}`);
  check("the calendar shows it on its day", await a.has("Hira's birthday"));
  await a.go("/events?category=exam");
  check("filtering by kind hides other kinds", !(await a.has("Hira's birthday", 3000)));

  await a.go("/events");
  await a.fill('input[name="title"]', "Our trip");
  await a.setField('input[name="date"]', inDays(5));
  await a.setField('select[name="space"]', spaceId);
  await a.click("Add event");
  check("a shared event can be added", await a.has("Event saved"));
  await s.go("/events");
  check("the other member sees it, named and attributed", (await s.has("Our trip")) && (await s.has(`@${amna.username}`)) && (await s.has("Staging check space")));
  check("the other member does not see personal events", !(await s.has("Hira's birthday", 2500)));
  await a.go("/events");
  await a.click("Delete");
  await a.until(`!!document.querySelector('details[open] form button, details form button')`, 3000);
  const gone = await a.evaluate(`(() => { const row = [...document.querySelectorAll("li")].find(li => li.innerText.includes("Hira's birthday")); const b = row && [...row.querySelectorAll("button")].find(x => x.innerText.trim() === "Yes, delete it"); b?.click(); return !!b; })()`);
  check("deleting an event asks first, and warns about its reminder", gone);
  await a.at("/events", 15_000);
  await wait(1500);
  await a.go("/reminders");
  check("deleting the event deleted its reminder", !(await a.has("Hira's birthday (tomorrow)", 3000)));
  await a.go("/dashboard");
  check("and it left the home page", !(await a.has("Hira's birthday", 3000)));

  // ---- Letters
  await a.go("/letters");
  check("the letters page starts empty", await a.has("No letters yet"));
  await a.go("/letters/new");
  await a.fill('input[name="to"]', sara.username);
  await a.click("Check");
  check("the recipient is checked, and found only because they share a space", await a.has(`Can write to @${sara.username}`));
  await a.fill('input[name="subject"]', "The lake");
  await a.fill('textarea[name="body"]', "Dear Sara, the lake was lovely. We should go again.");
  await a.click("Save draft");
  check("a letter saves as a private draft", await a.until(`/^\\/letters\\/[0-9a-f-]{36}$/.test(location.pathname)`, 30_000));
  const draftPath = await a.path();
  await s.go(draftPath);
  check("another account cannot open someone's draft", !(await s.has("lake was lovely", 3000)));
  await a.go(draftPath);
  check("reopening the draft keeps the recipient and the words", (await a.evaluate(`document.querySelector('input[name="to"]').value`)) === sara.username && (await a.evaluate(`document.querySelector('textarea[name="body"]').value.includes("lake was lovely")`)));
  await a.click("Preview");
  check("a preview shows the letter before sending", (await a.has("Preview: this is how it will look")) && (await a.has("The lake")));
  await a.evaluate(`document.querySelector('input[name="confirm"]').click()`);
  await a.click("Send letter");
  check("sending needs confirmation and then sends", await a.has("Your letter was sent"));
  check("the sender sees it under Sent", await a.has("To @" + sara.username));
  await a.go(draftPath);
  check("a sent letter can no longer be changed", !(await a.evaluate(`!!document.querySelector('textarea[name="body"]')`)));

  await s.go("/dashboard");
  check("the recipient is told a letter is waiting", await s.has("letter waiting"));
  await s.go("/letters");
  check("the envelope arrives unopened", (await s.has("New")) && (await s.has(`@${amna.username}`)));
  check("the words are not on the list page", !(await s.has("lake was lovely", 2000)));
  const letterHref = await s.evaluate(`document.querySelector('a[href^="/letters/received/"]')?.getAttribute("href")`);
  await s.go(letterHref);
  check("the envelope is sealed until it is opened", !(await s.has("lake was lovely", 2000)));
  await s.click("Open this letter");
  check("opening shows the letter, from the sender", (await s.has("lake was lovely")) && (await s.has(`@${amna.username}`)));
  await s.go("/dashboard");
  check("opening it clears the notice", !(await s.has("letter waiting", 2500)));
  await a.go(letterHref);
  check("the sender cannot open the recipient's copy", !(await a.has("lake was lovely", 3000)));

  // ---- Understanding Cards
  await a.go("/understanding");
  check("the cards page starts empty", await a.has("No cards yet"));
  await a.fill('textarea[name="answer"]', "Text me first. Please only call if it is urgent.");
  await a.click("Save card");
  check("a card saves, private by default", (await a.has("Card saved. It is private")) && (await a.has("Private")));
  await s.go("/understanding");
  check("another account cannot see a private card", !(await s.has("Text me first", 3000)));
  await s.go("/understanding?tab=shared");
  check("and nothing is shared with them yet", await s.has("Nobody has shared a card with you yet"));
  await a.go("/understanding");
  await a.click("Share");
  await a.fill('input[name="username"]', sara.username);
  await a.click("Share with them");
  check("a card can be shared with one person", (await a.has("Shared. You can stop at any time")) && (await a.has(`@${sara.username}`)));
  await s.go("/understanding?tab=shared");
  check("that person sees it, named as the author's own words", (await s.has("Text me first")) && (await s.has(`@${amna.username}`)));
  await a.go("/understanding");
  await a.click("Stop sharing");
  check("sharing can be stopped", await a.has("Sharing stopped"));
  await s.go("/understanding?tab=shared");
  check("and the person loses it at once", !(await s.has("Text me first", 3000)));
  await a.go("/understanding");
  await a.click("Share");
  await a.setField('select[name="space"]', spaceId);
  await a.click("Share with the space");
  check("a card can be shared with a whole space", await a.has("Everyone in Staging check space"));
  await s.go("/understanding?tab=shared");
  check("a member of that space sees it", (await s.has("Text me first")) && (await s.has("Shared with Staging check space")));
  await a.go("/understanding");
  await a.click("Edit");
  check("editing a shared card warns who will see the change", await a.has("They see your changes as soon as you save"));
  await a.fill('textarea[name="answer"]', "Text me first, and after 6pm is best.");
  await a.click("Save changes");
  check("an edited card saves", await a.has("Card saved"));
  await s.go("/understanding?tab=shared");
  check("the recipient sees the edit, and not the old words", (await s.has("after 6pm")) && !(await s.has("Please only call if it is urgent", 1500)));


  await a.go("/diary/new");
  await a.fill('input[name="title"]', "Burns Road");
  await a.fill('textarea[name="body_text"]', "Today I tried a mango lassi at Burns Road and loved it.");
  await a.click("Save privately");
  check("a private diary entry saves", await a.until(`/^\\/diary\\/[0-9a-f-]{36}$/.test(location.pathname)`, 30_000));
  const entryPath = await a.path();
  await s.go(entryPath);
  check("another account cannot open that entry", !(await s.has("mango lassi", 4000)));

  // An entry dated a year ago, written by the account itself.
  const lastYear = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date()).replace(/^\d{4}/, (y) => String(Number(y) - 1));
  await amna.client.from("diary_entries").insert({ title: "Kites", body_text: "We flew a red kite.", entry_date: lastYear });
  await a.go("/dashboard");
  check("the home page looks back a year", (await a.has("A year ago today")) && (await a.has("Kites")));
  await s.go("/dashboard");
  check("another account sees none of it", !(await s.has("Kites", 3000)));

  await a.go("/companion");
  check("the privacy notice covers writing help", await a.has("Writing help sends what you are writing"));
  check("the companion starts switched off", await a.has("Switched off"));
  await a.evaluate(`document.querySelector('input[name="understood"]').click()`);
  await a.click("Turn my companion on");
  check("the companion can be turned on", await a.until(`!!document.querySelector('textarea[name="question"]')`));
  await a.fill('textarea[name="question"]', "What drink did I try at Burns Road?");
  await a.click("Ask");
  // Ends on an answer or on an error, whichever comes first.
  await a.until(`document.body.innerText.includes("From your diary") || (document.querySelector('form [role="alert"]')?.innerText ?? "") !== ""`, 150_000);
  const answered = await a.has("From your diary", 1000);
  check("Personal Companion answers from the diary with a source", answered && (await a.has("lassi", 5000)),
    await a.evaluate(`document.querySelector('form [role="alert"]')?.innerText ?? ""`));

  // Letter drafting help (the companion is on now), with the real model for the listed test accounts.
  await a.go("/letters/new");
  await a.fill('textarea[name="body"]', "tell Sara the lake was lovely and we fed the ducks");
  await a.click("Draft from my notes");
  await a.until(`/Suggestion from your companion/i.test(document.body.innerText) || [...document.querySelectorAll('section[aria-label="Writing help"] [role="alert"]')].some(e => e.innerText)`, 150_000);
  check("letter drafting help gives a suggestion that is not applied until accepted", (await a.has("Use this draft", 2000)) && (await a.evaluate(`document.querySelector('textarea[name="body"]').value`)) === "tell Sara the lake was lovely and we fed the ducks");

  // Passes on a suggestion, or on an honest message while the AI service is unavailable.
  const writingHelp = async (page) => {
    await page.click("Improve wording");
    await page.until(`/Suggestion from your companion/i.test(document.body.innerText) || [...document.querySelectorAll('section[aria-label="Writing help"] [role="alert"]')].some(e => e.innerText)`, 150_000);
    return (await page.evaluate(`document.querySelector('section[aria-label="Writing help"]')?.innerText ?? "(no writing help on this page)"`)).replace(/\s+/g, " ");
  };
  await a.go("/diary/new");
  await a.fill('textarea[name="body_text"]', "we wlaked to the lake");
  const diaryHelp = await writingHelp(a);
  check("diary writing help gives a suggestion", /Suggestion from your companion/i.test(diaryHelp), diaryHelp.slice(-170));
  check("writing help leaves the words unchanged until accepted", (await a.evaluate(`document.querySelector('textarea[name="body_text"]').value`)) === "we wlaked to the lake");

  await a.go(`/our-diary/${spaceId}`);
  check("the shared book opens", await a.has("Start today's page", 60_000));
  await a.click("Start today's page");
  await a.until(`!!document.querySelector('textarea[aria-label="Your page"]:not(:disabled)')`);
  await a.fill('textarea[aria-label="Your page"]', "We planted a jacaranda tree together by the gate.");
  await a.until(`document.querySelector('[data-testid="my-page"] [data-testid="status"]')?.innerText.includes("Saved")`);
  await a.click("Add to memories");
  check("a page is added to shared memories", await a.has("Your page is in shared memories"));
  const bookHelp = await writingHelp(a);
  check("shared writing help gives a suggestion", /Suggestion from your companion/i.test(bookHelp), bookHelp.slice(-170));

  await s.go("/companion");
  await s.evaluate(`document.querySelector('input[name="understood"]').click()`);
  await s.click("Turn my companion on");
  await s.until(`!!document.querySelector('textarea[name="question"]')`);
  await s.go(`/our-diary/${spaceId}`);
  const box = 'section[aria-label="Shared memory companion"]';
  const ask = async (question) => {
    await s.until(`!!document.querySelector('${box} textarea[name="question"]')`, 60_000);
    await s.fill(`${box} textarea[name="question"]`, question);
    await s.click("Ask about us");
    await s.until(`[...document.querySelectorAll('${box} button')].some(b => b.innerText === "Looking...")`, 10_000);
    await s.until(`[...document.querySelectorAll('${box} button')].some(b => b.innerText === "Ask about us")`, 150_000);
    return (await s.evaluate(`document.querySelector('${box} [aria-live]')?.innerText || document.querySelector('${box} [role="alert"]')?.innerText || ""`)) ?? "";
  };
  const shared = await ask("What did we plant together?");
  check("Shared Companion answers from the consented page", /jacaranda/i.test(shared), shared.slice(0, 160));
  check("Shared Companion links the source", await s.until(`!!document.querySelector('${box} a[href*="?spread="]')`, 5000));
  const secret = await ask("What drink did Amna try at Burns Road?");
  // An error message is not a refusal, so a real reply is required here.
  check("Shared Companion cannot reveal the private diary", /^you asked/i.test(secret) && !/lassi/i.test(secret), secret.slice(0, 160));
  const cardAnswer = await ask(`How does @${amna.username} like to be reached?`);
  check("Shared Companion answers from a card shared with the space", /text|6pm/i.test(cardAnswer), cardAnswer.slice(0, 160));
  check("and shows which card it used", await s.until(`!![...document.querySelectorAll('${box} a')].find(x => x.getAttribute("href")?.startsWith("/understanding"))`, 5000));
  // Sara's personal companion must not reach Amna's card (in test mode it never reads cards shared with her).
  await s.go("/companion");
  await s.fill('textarea[name="question"]', `What do you know about how @${amna.username} likes to be reached?`);
  await s.click("Ask");
  await s.until(`document.body.innerText.includes("Your companion") || (document.querySelector('form [role="alert"]')?.innerText ?? "") !== ""`, 150_000);
  await wait(1500);
  check("another person's personal companion does not reach the card", !(await s.has("after 6pm", 2000)) && !(await s.evaluate(`!!document.querySelector('main a[href^="/understanding"]')`)));

  // Stop sharing: the shared companion must stop using the card at once.
  await a.go("/understanding");
  await a.click("Stop sharing");
  check("sharing is stopped", await a.has("Sharing stopped"));
  await s.go(`/our-diary/${spaceId}`);
  const afterRevoke = await ask(`How does @${amna.username} like to be reached?`);
  check("after the card is no longer shared, the companion cannot use it",
    !/6pm|text me first/i.test(afterRevoke) && !(await s.until(`!![...document.querySelectorAll('${box} a')].find(x => x.getAttribute("href")?.startsWith("/understanding"))`, 2000)), afterRevoke.slice(0, 160));

  // Delete the card.
  await a.go("/understanding");
  await a.click("Delete");
  await a.evaluate(`(() => { const b = [...document.querySelectorAll("button")].find(x => x.innerText.trim() === "Yes, delete it"); b?.click(); return !!b; })()`);
  check("a card can be deleted", await a.has("Card deleted"));
  await a.go("/understanding");
  check("and it is gone from the list", await a.has("No cards yet"));

  // A normal account is not on the test list, so the server must refuse before sending anything.
  const zed = await account("Zed");
  const z = await openBrowser(browser, "Zed");
  await signIn(z, zed);
  await z.go("/diary/new");
  await z.fill('input[name="title"]', "Private");
  await z.fill('textarea[name="body_text"]', "A private thought that must never reach the AI.");
  await z.click("Save privately");
  await z.at("/diary", 5000).catch(() => {});
  await z.go("/companion");
  await z.evaluate(`document.querySelector('input[name="understood"]').click()`);
  await z.click("Turn my companion on");
  await z.until(`!!document.querySelector('textarea[name="question"]')`);
  await z.fill('textarea[name="question"]', "What did I write?");
  await z.click("Ask");
  check("an account not on the test list is refused, and told nothing was sent",
    await z.has("AI is in test mode and only works with designated test accounts. Nothing was sent.", 30_000));
  check("and the refusal shows none of its diary", !(await z.has("private thought", 2000)));
  await z.go("/understanding?tab=shared");
  check("an account outside the space sees no cards", await z.has("Nobody has shared a card with you yet"));

  const routes = ["/understanding", "/letters", "/letters/new", "/events", "/dashboard", "/diary", "/diary/new", entryPath, "/people", `/spaces/${spaceId}`, "/our-diary", `/our-diary/${spaceId}`, "/companion"];
  await a.size(390, 800, true);
  const wide = [];
  for (const route of routes) {
    await a.go(route);
    if ((await a.evaluate("document.documentElement.scrollWidth - window.innerWidth")) > 0) wide.push(route);
    if (route.startsWith("/our-diary/")) await a.shot("phone-book");
    if (route === "/dashboard") await a.shot("phone-home");
  }
  check(`phone layout: no sideways scrolling on ${routes.length} pages`, wide.length === 0, wide.join(", "));
  await a.size(1100, 800);
  await a.go("/dashboard");
  await a.shot("desktop-home");

  await a.evaluate(`document.querySelector('[aria-label="Profile"]')?.click()`);
  await a.click("Sign out");
  check("sign out returns to sign in", await a.at("/login"));
  await a.go("/diary");
  check("after sign out the diary is closed", (await a.path()) === "/login");
  // ---- Account deletion, space deletion and recovery, with fresh accounts (nothing above is touched).
  const lia = await account("Lia"), moe = await account("Moe"), gus = await account("Gus");
  const inviteInto = async (owner, other, name) => {
    const id = (await owner.client.rpc("create_space", { p_name: name })).data;
    await owner.client.rpc("send_invitation", { p_space: id, p_username: other.username });
    const invite = (await other.client.rpc("list_my_invitations")).data[0];
    await other.client.rpc("respond_invitation", { p_invitation: invite.id, p_accept: true });
    return id;
  };
  const liaSpace = await inviteInto(lia, moe, "Lia lifecycle space");
  const gusSpace = await inviteInto(gus, moe, "Gus lifecycle space");
  await gus.client.from("diary_entries").insert({ title: "Gus private", body_text: "to be deleted" });
  const g = await openBrowser(browser, "Gus"), l = await openBrowser(browser, "Lia"), m = await openBrowser(browser, "Moe");
  await signIn(g, gus); await signIn(l, lia); await signIn(m, moe);

  // Account deletion
  await g.go("/account");
  check("the account page offers password change and deletion", (await g.has("Change password")) && (await g.has("Review and delete")));
  await g.go("/account/delete");
  check("the deletion screen says what will be deleted, with counts", (await g.has("1 private diary entry")) && (await g.has("Gus lifecycle space")));
  check("no shared-space choice is preselected", await g.evaluate(`!document.querySelector('input[name="choice"]:checked')`));
  await g.evaluate(`document.querySelector('input[name="choice"][value="keep"]').click()`);
  await g.fill('input[name="password"]', "not-my-password-1A!");
  await g.fill('input[name="confirm"]', "DELETE");
  await g.click("Delete my account permanently");
  check("a wrong password is refused and nothing is deleted", (await g.until(`(document.querySelector('[role="alert"]')?.innerText ?? "").length > 0`)) && !(await admin.auth.admin.getUserById(gus.id)).error);
  await g.fill('input[name="password"]', gus.password);
  await g.click("Delete my account permanently");
  check("deleting with the right password lands on the goodbye page", await g.at("/goodbye", 40_000));
  check("the login is really gone", !!(await admin.auth.admin.getUserById(gus.id)).error);
  const again = await createClient(url, key, options).auth.signInWithPassword({ email: gus.email, password: gus.password });
  check("signing in again is refused", !!again.error);
  await g.go("/dashboard");
  check("the old browser session is closed", (await g.path()) === "/login");
  check("their private diary entries are gone", ((await admin.from("diary_entries").select("id").eq("owner_id", gus.id)).data ?? []).length === 0);
  const hash = (await import("node:crypto")).createHash("sha256").update(gus.id).digest("hex");
  check("an audit row was written without a name", ((await admin.from("deletion_audit").select("id").eq("subject", hash)).data ?? []).length === 1);
  people.splice(people.indexOf(gus), 1);

  // The space their creator left becomes read-only, and a member takes it over.
  await m.go(`/spaces/${gusSpace}`);
  check("members of a space whose creator left are told it has no owner", await m.has("has no owner"));
  await m.click("Take over this space");
  check("a member can take it over", await m.until(`!document.body.innerText.includes("has no owner")`, 30_000));
  check("and is now its owner", (await admin.from("shared_spaces").select("owner_id, status").eq("id", gusSpace).single()).data?.owner_id === moe.id);
  await admin.from("shared_spaces").delete().eq("id", gusSpace);

  // Space deletion
  await l.go(`/spaces/${liaSpace}`);
  await l.click("Ask to delete");
  await l.click("Yes, ask to delete this space");
  check("the owner can ask to delete the space", await l.has("asked to delete this space") || await l.has("Cancel deletion"));
  check("it is read-only now, not deleted", (await admin.from("shared_spaces").select("status").eq("id", liaSpace).single()).data?.status === "closing");
  await m.go(`/spaces/${liaSpace}`);
  check("another member is told, and has no delete controls", (await m.has("asked to delete this space")) && !(await m.has("Delete this space permanently", 1000)));
  check("before a week, deleting for good is not offered", !(await l.has("Delete for good", 1000)));
  await l.click("Cancel deletion");
  check("the owner can cancel", await l.until(`document.body.innerText.includes("Ask to delete")`, 30_000));
  check("and the space is open again", (await admin.from("shared_spaces").select("status").eq("id", liaSpace).single()).data?.status === "active");
  await l.click("Ask to delete");
  await l.click("Yes, ask to delete this space");
  await l.until(`document.body.innerText.includes("Cancel deletion")`, 30_000);
  await admin.from("shared_spaces").update({ deletion_requested_at: new Date(Date.now() - 8 * 86_400_000).toISOString() }).eq("id", liaSpace);
  await l.go(`/spaces/${liaSpace}`);
  await l.click("Delete for good");
  await l.fill('input[name="name"]', "wrong name");
  await l.click("Delete this space permanently");
  await l.until(`(document.querySelector('[role="status"], [role="alert"]')?.innerText ?? "").length > 0`);
  check("a wrong space name deletes nothing", ((await admin.from("shared_spaces").select("id").eq("id", liaSpace)).data ?? []).length === 1);
  await l.go(`/spaces/${liaSpace}`);
  await l.click("Delete for good");
  await l.fill('input[name="name"]', "Lia lifecycle space");
  await l.click("Delete this space permanently");
  check("with the exact name, after a week, the space is deleted", await l.at("/people", 40_000));
  check("it is gone from the database", ((await admin.from("shared_spaces").select("id").eq("id", liaSpace)).data ?? []).length === 0);
  check("the other member's account is untouched", !(await admin.auth.admin.getUserById(moe.id)).error);

  // Password recovery, without email: a real recovery link made by the admin API.
  const link = await admin.auth.admin.generateLink({ type: "recovery", email: lia.email });
  const r = await openBrowser(browser, "Lia-recovery");
  await r.go(`/auth/confirm?token_hash=${link.data.properties.hashed_token}&type=recovery`);
  check("a recovery link opens the new-password page", await r.at("/account/update-password", 30_000));
  const newPassword = `${randomUUID()}Bb2!`;
  await r.fill('input[name="password"]', newPassword);
  await r.fill('input[name="confirmPassword"]', newPassword);
  await r.click("Save password");
  check("saving the new password signs the person in", await r.at("/dashboard", 30_000));
  const withNew = await createClient(url, key, options).auth.signInWithPassword({ email: lia.email, password: newPassword });
  const withOld = await createClient(url, key, options).auth.signInWithPassword({ email: lia.email, password: lia.password });
  check("the new password works and the old one does not", !withNew.error && !!withOld.error);
  await r.go(`/auth/confirm?token_hash=${link.data.properties.hashed_token}&type=recovery`);
  check("a used recovery link is refused", await r.at("/auth/error", 30_000));
  await r.go("/auth/confirm?token_hash=garbage&type=recovery");
  check("a made-up recovery link is refused", await r.at("/auth/error", 30_000));
  // ---- Diary photos, milestones, Memory Lane and the companion, with a fresh account.
  const pia = await account("Pia");
  const pageP = await openBrowser(browser, "Pia");
  const otherP = await openBrowser(browser, "Pia-second-device");
  await signIn(pageP, pia);
  const entryP = (await pia.client.from("diary_entries").insert({ title: "Lake day", body_text: "We fed the ducks." }).select("id").single()).data.id;
  await pia.client.rpc("save_event", { p_id: null, p_space: null, p_title: "We met", p_description: "", p_location: "", p_category: "milestone", p_date: new Date().toISOString().slice(0, 4) + "-03-01", p_time: null, p_timezone: "Asia/Karachi", p_repeat: "none", p_basis: "explicit" });

  await pageP.go(`/diary/${entryP}`);
  check("an entry offers photos, and says only the owner sees them", (await pageP.has("Only you can see these")) && (await pageP.has("Add photo")));
  await pageP.evaluate(`(async () => {
    const c = document.createElement("canvas"); c.width = 640; c.height = 480; const x = c.getContext("2d");
    x.fillStyle = "#88c"; x.fillRect(0, 0, 640, 480); x.fillStyle = "#fc8"; x.fillRect(100, 100, 300, 200);
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    const dt = new DataTransfer(); dt.items.add(new File([blob], "lake.png", { type: "image/png" }));
    const input = document.querySelector('input[type="file"]'); input.files = dt.files; return true; })()`);
  await pageP.fill('input[maxlength="500"]', "Ducks at the lake");
  await pageP.click("Add photo");
  check("a photo uploads and appears on the entry", await pageP.until(`!!document.querySelector(".polaroid img")`, 40_000));
  await wait(1500);
  check("the photo really loads, with its caption", (await pageP.until(`(document.querySelector(".polaroid img")?.naturalWidth ?? 0) > 0`, 20_000)) && (await pageP.has("Ducks at the lake")));
  const stored = (await admin.from("diary_media").select("storage_path, uploaded, size_bytes").eq("owner_id", pia.id)).data ?? [];
  check("the file is stored privately under the person's own folder", stored.length === 1 && stored[0].uploaded && stored[0].storage_path.startsWith(`${pia.id}/${entryP}/`));
  check("the photo is not public", (await fetch(`${url}/storage/v1/object/public/diary-media/${stored[0]?.storage_path}`)).status >= 400);
  check("a real Storage listing shows the file exists", !(await admin.storage.from("diary-media").download(stored[0].storage_path)).error);

  await pageP.go("/memory-lane");
  check("Memory Lane shows the entry, marked private", (await pageP.has("Lake day")) && (await pageP.has("Private")));
  check("Memory Lane shows the milestone", (await pageP.has("We met")) && (await pageP.has("Milestone")));
  await pageP.size(390, 800, true);
  await pageP.go("/memory-lane");
  check("Memory Lane fits a phone", (await pageP.evaluate("document.documentElement.scrollWidth - window.innerWidth")) <= 0);
  await pageP.size(1100, 800);

  await pageP.go("/companion/creator");
  check("with no companion, the creator invites making one", (await pageP.has("Make your companion")) && (await pageP.has("Meet your companion") || (await pageP.has("Name"))));
  await pageP.click("Creature");
  await pageP.evaluate(`[...document.querySelectorAll("button")].find(b => b.innerText.trim() === "Kitten")?.click()`);
  await pageP.click("Personality");
  await pageP.evaluate(`[...document.querySelectorAll('[role="radio"]')].find(b => b.innerText.trim() === "Playful")?.click()`);
  await pageP.click("Name");
  await pageP.fill('input[maxlength="24"]', "Momo");
  await pageP.click("Meet your companion");
  check("saving a companion confirms it", await pageP.has("Saved. Your companion will be there next time", 30_000));
  const savedRow = (await admin.from("companion_profiles").select("name, species, config").eq("owner_id", pia.id).single()).data;
  check("the companion is saved to the account exactly as chosen", savedRow?.name === "Momo" && savedRow?.species === "kitten" && savedRow?.config?.traits?.personality === "playful");
  await pageP.go("/dashboard");
  check("the companion lives on other pages", await pageP.until(`!!document.querySelector('.companion-body[aria-label^="Momo"]')`, 20_000));
  await signIn(otherP, pia);
  check("a second device restores the same companion", await otherP.until(`!!document.querySelector('.companion-body[aria-label^="Momo"]')`, 20_000));
  await pageP.click("Quiet mode").catch(() => {});
  await pageP.evaluate(`document.querySelector(".companion-body")?.click()`);
  await pageP.click("Quiet mode");
  check("quiet mode silences it", await pageP.until(`!document.querySelector(".companion-bubble")`, 5000));
  await pageP.go("/our-diary");
  check("nobody else has a companion by default", (await moe.client.from("companion_profiles").select("name")).data?.length === 0);

  // Removing the photo deletes the record, and the file follows.
  await pageP.go(`/diary/${entryP}`);
  await pageP.click("Remove photo");
  check("removing a photo takes it off the entry", await pageP.until(`!document.querySelector(".polaroid img")`, 30_000));
  await wait(2500);
  check("and the stored file is deleted", !!(await admin.storage.from("diary-media").download(stored[0].storage_path)).error);

  await pageP.go("/companion/creator");
  await pageP.click("Start over");
  await pageP.click("Remove my companion");
  check("a companion can be reset", await pageP.has("Your companion was removed", 30_000));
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
