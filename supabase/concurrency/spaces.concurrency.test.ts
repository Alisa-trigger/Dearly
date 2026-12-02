/**
 * Simultaneous requests against a real, temporary Postgres on this computer, using
 * several connections. Nothing outside the temporary folder is touched.
 * SPACES_SQL can point at another version of the migration to check that these
 * tests fail against it.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { Client } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { migrationFiles, migrationSql, SCHEMA } from "../local/schema";
import { STAND_IN } from "../local/stand-in";

const id = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`;
const folder = mkdtempSync(join(tmpdir(), "dearly-pg-"));
let server: EmbeddedPostgres;
let port: number;
let admin: Client;
const open: Client[] = [];

const freePort = () =>
  new Promise<number>((resolve) => {
    const probe = createServer().listen(0, () => {
      const address = probe.address() as { port: number };
      probe.close(() => resolve(address.port));
    });
  });

async function connect(user?: string) {
  const client = new Client({ host: "127.0.0.1", port, user: "postgres", password: "local-only", database: "postgres" });
  await client.connect();
  if (user) {
    await client.query("select set_config('test.uid', $1, false)", [user]);
    await client.query("set role authenticated");
  }
  open.push(client);
  return client;
}

const call = async (client: Client, expression: string, params: unknown[] = []) =>
  (await client.query(`select ${expression} as result`, params)).rows[0].result;

/** Waits until another connection is blocked behind a lock. */
async function waitUntilBlocked() {
  for (let i = 0; i < 100; i++) {
    const { rows } = await admin.query("select 1 from pg_stat_activity where wait_event_type = 'Lock'");
    if (rows.length) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("The second request never reached the lock.");
}

beforeAll(async () => {
  port = await freePort();
  server = new EmbeddedPostgres({
    databaseDir: join(folder, "data"),
    port,
    user: "postgres",
    password: "local-only",
    // The folder is removed below; the library's own removal fails on locked files.
    persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
  });
  await server.initialise();
  await server.start();
  admin = await connect();
  await admin.query(STAND_IN);
  for (const file of migrationFiles()) {
    const other = file.includes("spaces") && process.env.SPACES_SQL;
    await admin.query(other ? readFileSync(other, "utf8") : migrationSql(file));
  }
}, 180000);

afterAll(async () => {
  await Promise.allSettled(open.map((client) => client.end()));
  await server?.stop();
  try {
    rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
  } catch {
    // Windows may keep the files locked briefly; a leftover temporary folder is harmless.
  }
}, 60000);

let next = 0;
async function newUser() {
  const user = id(++next);
  await admin.query("insert into auth.users (id) values ($1)", [user]);
  return user;
}
const usernameOf = async (user: string) =>
  (await admin.query("select username from public.profiles where id = $1", [user])).rows[0].username;

beforeEach(() => admin.query("delete from private.rate_events"));
// Close each test's connections (all but admin's), or the server runs out of them.
afterEach(async () => {
  await Promise.allSettled(open.splice(1).map((client) => client.end()));
});

describe("simultaneous requests (real Postgres)", () => {
  it("a second request for the same account cannot report success", async () => {
    const user = await newUser();
    const first = await connect(user);
    const second = await connect(user);

    await first.query("begin");
    expect(await call(first, "public.set_username('first_name')")).toBe("ok");
    // Starts while the first is uncommitted, so it still sees no username.
    const pending = call(second, "public.set_username('second_name')");
    await waitUntilBlocked();
    await first.query("commit");

    expect(await pending).toBe("already_set");
    expect(await usernameOf(user)).toBe("first_name");
  });

  it("many requests for one account assign exactly one name and report exactly one success", async () => {
    const user = await newUser();
    const clients = await Promise.all(Array.from({ length: 8 }, () => connect(user)));
    const results = await Promise.all(clients.map((client, i) => call(client, "public.set_username($1)", [`burst_${i}`])));

    expect(results.filter((result) => result === "ok")).toHaveLength(1);
    expect(results.every((result) => ["ok", "already_set", "rate_limited"].includes(result))).toBe(true);
    expect(await usernameOf(user)).toBe(`burst_${results.indexOf("ok")}`);
  });

  it("two accounts wanting one name: one gets it, the other is told it is taken", async () => {
    const [a, b] = [await newUser(), await newUser()];
    const [first, second] = [await connect(a), await connect(b)];

    await first.query("begin");
    expect(await call(first, "public.set_username('wanted')")).toBe("ok");
    const pending = call(second, "public.set_username('wanted')");
    await waitUntilBlocked();
    await first.query("commit");

    expect(await pending).toBe("taken");
    expect(await usernameOf(b)).toBeNull();
  });

  it("simultaneous searches cannot exceed the limit", async () => {
    const user = await newUser();
    const setup = await connect(user);
    await call(setup, "public.set_username('searcher')");
    await call(setup, "public.create_space('S')");
    const clients = await Promise.all(Array.from({ length: 20 }, () => connect(user)));
    const results = await Promise.all(
      clients.map(async (client) => (await client.query("select status from public.find_user('nobody')")).rows[0].status),
    );
    expect(results.filter((status) => status !== "rate_limited")).toHaveLength(10);
  });

  it("two devices saving one page at once: one is stored, the other must merge first", async () => {
    const user = await newUser();
    const [first, second] = [await connect(user), await connect(user)];
    await call(first, "public.set_username('writer')");
    const space = await call(first, "public.create_space('Book')");
    const spread = await call(first, "public.create_spread($1, '2026-11-29')", [space]);
    const page = await call(first, "public.open_page($1)", [spread]);
    const save = (client: Client, text: string) =>
      client.query("select status, version from public.save_page($1, $2, $3, 0)", [page, Buffer.from(text).toString("base64"), text]);

    await first.query("begin");
    expect((await save(first, "from the laptop")).rows[0]).toEqual({ status: "ok", version: 1 });
    const pending = save(second, "from the phone");
    await waitUntilBlocked();
    await first.query("commit");

    expect((await pending).rows[0]).toEqual({ status: "stale", version: 1 });
    const stored = await admin.query("select body_text from public.book_pages where id = $1", [page]);
    expect(stored.rows).toEqual([{ body_text: "from the laptop" }]);
  });

  it("spreads created at the same moment get different positions", async () => {
    const user = await newUser();
    const setup = await connect(user);
    await call(setup, "public.set_username('maker')");
    const space = await call(setup, "public.create_space('Book 2')");
    const clients = await Promise.all(Array.from({ length: 6 }, () => connect(user)));
    await Promise.all(clients.map((client) => call(client, "public.create_spread($1, '2026-11-29')", [space])));
    const { rows } = await admin.query("select position from public.book_spreads where space_id = $1 order by position", [space]);
    expect(rows.map((r) => r.position)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  /** A user with their own space and one page. */
  async function writerWithPage(name: string) {
    const user = await newUser();
    const setup = await connect(user);
    await call(setup, "public.set_username($1)", [name]);
    const space = await call(setup, "public.create_space('Files')");
    const spread = await call(setup, "public.create_spread($1, '2026-11-29')", [space]);
    const page = await call(setup, "public.open_page($1)", [spread]);
    return { user, setup, space, page };
  }

  it("a reminder saved and completed many times at once is saved once and completed once", async () => {
    const user = await newUser();
    const clients = await Promise.all(Array.from({ length: 12 }, () => connect(user)));
    const save = (c: Client) =>
      c.query("select status from public.save_reminder(null, null, 'Pay fee', '', '2030-01-01 09:00', 'Asia/Karachi', 'weekly')");
    const saved = await Promise.all(clients.map(async (c) => (await save(c)).rows[0].status));
    expect(saved.filter((s) => s === "ok")).toHaveLength(1);
    expect(saved.filter((s) => s === "duplicate")).toHaveLength(11);

    const { rows } = await admin.query("select id, due_at::text as due from public.reminders where owner_id = $1", [user]);
    const done = await Promise.all(clients.map((c) => call(c, "public.complete_reminder($1, $2::timestamptz)", [rows[0].id, rows[0].due])));
    expect(done.filter((s) => s === "ok")).toHaveLength(1);
    const events = await admin.query("select count(*)::int n from public.reminder_events where reminder_id = $1", [rows[0].id]);
    expect(events.rows).toEqual([{ n: 1 }]);
  });

  it.runIf(SCHEMA === "proposed")("a letter sent many times at once makes exactly one copy", async () => {
    const { user, setup, space } = await writerWithPage("letterwriter");
    // A recipient who shares the space.
    const friend = await newUser();
    const friendClient = await connect(friend);
    await call(friendClient, "public.set_username('letterfriend')");
    await call(setup, "public.send_invitation($1, 'letterfriend', true)", [space]);
    const invite = (await friendClient.query("select id from public.list_my_invitations() where status = 'pending'")).rows[0].id;
    await call(friendClient, "public.respond_invitation($1, true)", [invite]);

    const draft = (await setup.query("select * from public.save_letter(null, 'letterfriend', 'Once', 'Only one copy.')")).rows[0];
    const clients = await Promise.all(Array.from({ length: 12 }, () => connect(user)));
    const results = await Promise.all(clients.map((c) => call(c, "public.send_letter($1)", [draft.id])));
    expect(results.filter((r) => r === "ok")).toHaveLength(1);
    expect(results.filter((r) => r === "already_sent")).toHaveLength(11);
    const copies = await admin.query("select count(*)::int n from public.sent_letters where recipient_id = $1", [friend]);
    expect(copies.rows).toEqual([{ n: 1 }]);
  });

  it("30 notes added at once give exactly 20", async () => {
    const { user, page } = await writerWithPage("noter");
    const clients = await Promise.all(Array.from({ length: 30 }, () => connect(user)));
    const results = await Promise.allSettled(
      clients.map((c) => call(c, "public.add_page_note_or_media($1, 'note', null, 'n', null, 0)", [page])),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(20);
    const { rows } = await admin.query("select count(*)::int n from public.page_media where page_id = $1", [page]);
    expect(rows).toEqual([{ n: 20 }]);
  });

  it("40 simultaneous direct uploads store nothing", async () => {
    const { user, space, page } = await writerWithPage("uploader");
    const clients = await Promise.all(Array.from({ length: 40 }, () => connect(user)));
    const results = await Promise.allSettled(
      clients.map((c, i) => c.query("insert into storage.objects (bucket_id, name) values ('book-media', $1)", [`${space}/${page}/${i}.jpg`])),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(0);
  });

  it("a draft saved on another device while resuming is not lost", async () => {
    const { user, setup, page } = await writerWithPage("drafter");
    await call(setup, "public.pause_page($1)", [page]);
    await call(setup, "public.save_draft($1, 'ZA==', 'older draft')", [page]);
    const [phone, laptop] = [await connect(user), await connect(user)];

    await phone.query("begin");
    expect(await call(phone, "public.save_draft($1, 'ZA==', 'newer from the phone')", [page])).toBe("ok");
    const pending = laptop.query("select status from public.resume_page($1, 'ZA==', 'older draft', 0)", [page]);
    await waitUntilBlocked();
    await phone.query("commit");

    expect((await pending).rows).toEqual([{ status: "draft_unpublished" }]);
    const { rows } = await admin.query("select body_text from public.page_drafts where page_id = $1", [page]);
    expect(rows).toEqual([{ body_text: "newer from the phone" }]);
  });
});
