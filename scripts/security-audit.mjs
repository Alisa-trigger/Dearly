// Security checks against a deployed site: upload limits and auth, cleanup-job auth, Storage
// privacy, secrets in browser bundles and in Git history. Temporary accounts only.
//   APP_URL=https://... node --env-file=.env.local scripts/security-audit.mjs
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const APP = process.env.APP_URL?.replace(/\/+$/, "");
if (!APP) throw new Error("Set APP_URL.");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const SECRET = process.env.SUPABASE_SECRET_KEY, CRON = process.env.CRON_SECRET;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, SECRET, options);
let failures = 0; const people = [];
const check = (name, ok, detail = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  -> ${detail}`}`); if (!ok) failures++; };

async function account() {
  const email = `e2e-test-${randomUUID()}@example.com`, password = `${randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  people.push(created.data.user.id);
  const jar = new Map();
  const client = createServerClient(url, key, { cookies: { getAll: () => [...jar].map(([name, value]) => ({ name, value })), setAll: (l) => l.forEach((c) => jar.set(c.name, c.value)) } });
  await client.auth.signInWithPassword({ email, password });
  return { id: created.data.user.id, client, cookie: () => [...jar].map(([n, v]) => `${n}=${v}`).join("; ") };
}
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const upload = async (who, entry, bytes, type = "image/png", name = "a.png") => {
  const form = new FormData();
  if (entry) form.set("entry", entry);
  form.set("file", new File([bytes], name, { type }));
  const res = await fetch(`${APP}/api/media/diary`, { method: "POST", body: form, headers: who ? { cookie: who.cookie() } : {} });
  return { status: res.status, text: await res.text() };
};

try {
  const a = await account(), b = await account();
  const entryA = (await a.client.from("diary_entries").insert({ title: "A", body_text: "x" }).select("id").single()).data.id;
  const entryB = (await b.client.from("diary_entries").insert({ title: "B", body_text: "x" }).select("id").single()).data.id;

  console.log("--- upload route");
  check("signed-out upload is refused (401)", (await upload(null, entryA, PNG)).status === 401);
  const ok = await upload(a, entryA, PNG);
  check("a valid photo for your own entry is accepted", ok.status === 200, `${ok.status} ${ok.text.slice(0, 100)}`);
  check("an upload to someone else's entry is refused as not found (404)", (await upload(a, entryB, PNG)).status === 404);
  check("a made-up entry id is refused (404)", (await upload(a, randomUUID(), PNG)).status === 404);
  check("a missing entry field is refused (400)", (await upload(a, "", PNG)).status === 400);
  check("a malformed entry id is refused (400)", (await upload(a, "not-a-uuid", PNG)).status === 400);
  const svg = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>".padEnd(40));
  check("SVG renamed to .png is refused (415)", (await upload(a, entryA, svg, "image/png", "x.png")).status === 415);
  check("SVG declared as SVG is refused (415)", (await upload(a, entryA, svg, "image/svg+xml", "x.svg")).status === 415);
  check("HTML pretending to be a photo is refused (415)", (await upload(a, entryA, Buffer.from("<html><script>1</script></html>".padEnd(40)), "image/png")).status === 415);
  check("a PDF is refused (415)", (await upload(a, entryA, Buffer.from("%PDF-1.7 ".padEnd(40)), "application/pdf", "x.pdf")).status === 415);
  check("a JPEG labelled as PNG is refused (415)", (await upload(a, entryA, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40)]), "image/png")).status === 415);
  const big = Buffer.concat([PNG, Buffer.alloc(4 * 1024 * 1024 + 10)]);
  check("a file over 4 MB is refused (413)", (await upload(a, entryA, big)).status === 413);
  check("an empty file is refused", (await upload(a, entryA, Buffer.alloc(0))).status >= 400);
  const get = await fetch(`${APP}/api/media/diary`);
  check("GET on the upload route is not allowed (405)", get.status === 405);
  const errorBodies = [(await upload(a, entryA, svg)).text, (await upload(null, entryA, PNG)).text].join(" ");
  check("error messages leak no keys or internals", !/secret|sb_|stack|supabase\.co|service_role|at \S+\.(js|ts)/i.test(errorBodies), errorBodies.slice(0, 120));

  let last = 0;
  for (let i = 0; i < 12; i++) last = (await upload(a, entryA, PNG)).status;
  check("an entry stops at 10 photos (409)", last === 409, `last status ${last}`);
  const rows = (await admin.from("diary_media").select("storage_path, uploaded").eq("entry_id", entryA)).data ?? [];
  check("exactly 10 photos are recorded, all confirmed", rows.length === 10 && rows.every((r) => r.uploaded), `${rows.length}`);

  console.log("--- Storage privacy");
  const path = rows[0].storage_path;
  const pub = await fetch(`${url}/storage/v1/object/public/diary-media/${path}`);
  check("the file is not reachable by a public link", pub.status >= 400);
  const anon = await fetch(`${url}/storage/v1/object/diary-media/${path}`, { headers: { apikey: key } });
  check("the file is not reachable with only the public key", anon.status >= 400);
  const bUrl = await b.client.storage.from("diary-media").createSignedUrl(path, 60);
  check("another account cannot get a signed link", !!bUrl.error);
  const aUrl = await a.client.storage.from("diary-media").createSignedUrl(path, 1);
  check("the owner gets a signed link that works", !aUrl.error && (await fetch(aUrl.data.signedUrl)).status === 200);
  await new Promise((r) => setTimeout(r, 3500));
  check("a signed link stops working after it expires", (await fetch(aUrl.data.signedUrl)).status >= 400);
  const tampered = aUrl.data.signedUrl.replace(/token=[^&]+/, "token=abc.def.ghi");
  check("a link with a changed token is refused", (await fetch(tampered)).status >= 400);

  console.log("--- cleanup job");
  check("the cleanup job refuses calls with no secret (401)", (await fetch(`${APP}/api/cron/media-cleanup`)).status === 401);
  check("the cleanup job refuses a wrong secret (401)", (await fetch(`${APP}/api/cron/media-cleanup`, { headers: { authorization: "Bearer wrong" } })).status === 401);
  check("the cleanup job refuses the Supabase key as its secret", (await fetch(`${APP}/api/cron/media-cleanup`, { headers: { authorization: `Bearer ${key}` } })).status === 401);
  const doomed = (await admin.from("diary_media").select("id, storage_path").eq("entry_id", entryA).limit(1)).data[0];
  check("before removal that file exists in Storage", !(await admin.storage.from("diary-media").download(doomed.storage_path)).error);
  await a.client.rpc("delete_diary_media", { p_id: doomed.id });
  const run = await fetch(`${APP}/api/cron/media-cleanup`, { headers: { authorization: `Bearer ${CRON}` } });
  const body = await run.json().catch(() => ({}));
  check("the cleanup job runs with the right secret and removes queued files", run.status === 200 && body.removed >= 1, `${run.status} ${JSON.stringify(body)}`);
  check("the removed file is really gone from Storage", !!(await admin.storage.from("diary-media").download(doomed.storage_path)).error);

  console.log("--- secrets in what the browser receives");
  const pages = ["/", "/login", "/register"];
  const html = [];
  for (const p of pages) html.push(await (await fetch(`${APP}${p}`)).text());
  html.push(await (await fetch(`${APP}/dashboard`, { headers: { cookie: a.cookie() } })).text());
  html.push(await (await fetch(`${APP}/companion/creator`, { headers: { cookie: a.cookie() } })).text());
  const scripts = new Set(html.flatMap((h) => [...h.matchAll(/\/_next\/static\/[^"'\s]+\.js/g)].map((m) => m[0])));
  let bundleText = html.join("\n");
  for (const s of scripts) bundleText += await (await fetch(`${APP}${s}`)).text();
  const needles = { "Supabase secret key": SECRET, "cron secret": CRON };
  for (const [label, value] of Object.entries(needles)) check(`the ${label} is not in any page or script (${scripts.size} scripts)`, !!value && !bundleText.includes(value));
  check("no sb_secret_ key pattern appears", !/sb_secret_[A-Za-z0-9_-]{10,}/.test(bundleText));
  check("no Gemini key pattern appears", !/AIza[0-9A-Za-z_-]{30,}/.test(bundleText));
  check("the name of the secret variable does not appear in browser code", !bundleText.includes("SUPABASE_SECRET_KEY"));
  check("no service_role token appears", !/"role"\s*:\s*"service_role"/.test(bundleText));
  const headers = (await fetch(`${APP}/login`)).headers;
  check("responses do not expose the secret in headers", ![...headers.values()].some((v) => SECRET && v.includes(SECRET)));

  console.log("--- Git history");
  const git = (args) => { try { return execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 }).trim(); } catch { return "ERR"; } };
  check("the Supabase secret key was never committed", git(["log", "--all", "--oneline", "-S", SECRET]) === "");
  check("the cron secret was never committed", git(["log", "--all", "--oneline", "-S", CRON]) === "");
  check("no secret-key or Gemini-key pattern was ever committed", git(["log", "--all", "--oneline", "-G", "sb_secret_[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}"]) === "");
  const tracked = git(["ls-files"]).split("\n");
  check("no .env file is tracked", !tracked.some((f) => /(^|\/)\.env($|\.local|\.production)/.test(f)));

  console.log("--- rate limit on uploads");
  let limited = 0;
  for (let i = 0; i < 70; i++) if ((await upload(a, "", PNG)).status === 429) limited++;
  check("repeated uploads eventually get 429", limited > 0, `${limited} of 70 limited`);
} catch (error) {
  check(`script error: ${error.message}`, false);
} finally {
  for (const id of people) await admin.auth.admin.deleteUser(id);
  await admin.from("media_deletions").select("path").is("deleted_at", null).limit(1);
  console.log(`temporary accounts removed: ${people.length}`);
  console.log(`failures: ${failures}`);
  process.exit(failures ? 1 : 0);
}
