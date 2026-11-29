"use client";

/** Loads one spread, keeps it live and saves this person's page. All calls run as the user, under RLS. */
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { flush, fromBase64, fromHex, PageSync, toBase64, type PageApi, type Remote, type SaveStatus } from "./core/page-sync";

export type Member = { username: string; display_name: string; role: string };
export type Spread = { id: string; spread_date: string; title: string | null; position: number };
export type Revision = { id: string; page_id: string; body_text: string; written_at: string };
export type Consent = "none" | "active" | "needs_update";
export type PageView = {
  username: string;
  name: string;
  mine: boolean;
  pageId: string | null;
  text: string;
  paused: boolean;
  edited: boolean;
  removed: boolean;
  online: boolean;
  typing: boolean;
};
export type SaveState = "saved" | "saving" | "offline" | "paused" | "readonly" | "slow";

type PageRow = {
  id: string; author_id: string | null; version: number; through_seq: number; paused: boolean;
  edited_at: string | null; removed_at: string | null; body_text: string;
};

const storageKey = (pageId: string) => `dearly:page:${pageId}`;

export function useBook(input: { spaceId: string; userId: string; me: string; initialSpread: string | null }) {
  const { spaceId, userId, me } = input;
  const [supabase] = useState(() => createClient());
  const [members, setMembers] = useState<Member[]>([]);
  const [spreads, setSpreads] = useState<Spread[]>([]);
  const [spreadId, setSpreadId] = useState<string | null>(input.initialSpread);
  const [pages, setPages] = useState<PageView[]>([]);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [consent, setConsent] = useState<Consent>("none");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [access, setAccess] = useState<"loading" | "ok" | "closed" | "none">("loading");
  const [message, setMessage] = useState("");

  const syncs = useRef(new Map<string, PageSync>());
  const mine = useRef<{ id: string | null; paused: boolean }>({ id: null, paused: false });
  const loaded = useRef(new Set<string>()); // own pages whose saved words were already recovered
  const typingUntil = useRef(0);
  const typingSignal = useRef(0); // when "writing" was last announced
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saving = useRef<Promise<void> | null>(null);

  const syncFor = (pageId: string) => {
    let sync = syncs.current.get(pageId);
    if (!sync) syncs.current.set(pageId, (sync = new PageSync()));
    return sync;
  };

  const fetchRemote = useCallback(
    async (pageId: string, since: number): Promise<Remote> => {
      const page = await supabase.from("book_pages").select("version, through_seq, yjs_state").eq("id", pageId).single();
      if (page.error) throw page.error;
      const needState = page.data.through_seq > since && page.data.yjs_state;
      const updates = await supabase.from("page_updates").select("seq, update_data").eq("page_id", pageId)
        .gt("seq", needState ? page.data.through_seq : since).order("seq");
      if (updates.error) throw updates.error;
      return {
        version: page.data.version,
        state: needState ? fromHex(page.data.yjs_state as string) : null,
        updates: updates.data.map((u) => fromHex(u.update_data as string)),
      };
    },
    [supabase],
  );

  const api = useCallback(
    (pageId: string): PageApi => ({
      save: async (update, body, base) => {
        const { data, error } = await supabase.rpc("save_page", { p_page: pageId, p_update: update, p_body: body, p_base_version: base });
        if (error) return { status: "offline", version: null };
        return data[0] as { status: SaveStatus; version: number | null };
      },
      fetchSince: (version) => fetchRemote(pageId, version),
    }),
    [supabase, fetchRemote],
  );

  const refreshOwn = useCallback(async (pageId: string) => {
    const [consents, revs] = await Promise.all([
      supabase.from("memory_consents").select("status").eq("page_id", pageId),
      supabase.from("page_revisions").select("id, page_id, body_text, written_at").eq("spread_id", spreadId!).order("written_at", { ascending: false }),
    ]);
    setConsent((consents.data?.[0]?.status as Consent) ?? "none");
    setRevisions(revs.data ?? []);
  }, [supabase, spreadId]);

  /** Sends my words: to the shared page, or to my private draft while paused. */
  const save = useCallback(async () => {
    const pageId = mine.current.id;
    if (!pageId) return;
    if (saving.current) await saving.current;
    const sync = syncFor(pageId);
    const run = (async () => {
      if (!sync.dirty) return;
      setSaveState("saving");
      if (mine.current.paused) {
        const sent = sync.pending();
        const { data, error } = await supabase.rpc("save_draft", { p_page: pageId, p_state: toBase64(sync.snapshot()), p_body: sent.body });
        if (error || data !== "ok") return setSaveState("offline");
        if (sync.value === sent.body) localStorage.removeItem(storageKey(pageId));
        return setSaveState("paused");
      }
      const status = await flush(sync, api(pageId)).catch(() => "offline" as const);
      if (status === "ok") {
        localStorage.removeItem(storageKey(pageId));
        setSaveState("saved");
        void refreshOwn(pageId);
      } else {
        setSaveState(status === "rate_limited" ? "slow" : status === "not_allowed" ? "readonly" : "offline");
      }
    })();
    saving.current = run;
    await run;
    saving.current = null;
  }, [api, refreshOwn, supabase]);

  /** Reads what is on the spread now. Used on load, on every live signal, and as a safety net. */
  const refresh = useCallback(async () => {
    const [space, spreadRows, memberRows, memberIds] = await Promise.all([
      supabase.from("shared_spaces").select("status").eq("id", spaceId).maybeSingle(),
      supabase.from("book_spreads").select("id, spread_date, title, position").eq("space_id", spaceId).order("position"),
      supabase.rpc("list_space_members", { p_space: spaceId }),
      supabase.from("shared_space_members").select("user_id, joined_at").eq("space_id", spaceId).eq("status", "active"),
    ]);
    if (space.error || spreadRows.error || memberRows.error || memberIds.error) return setSaveState("offline");
    if (!space.data) {
      setPages([]);
      return setAccess("none");
    }
    setAccess(space.data.status === "active" ? "ok" : "closed");
    setMembers(memberRows.data);
    setSpreads(spreadRows.data);
    const current = spreadRows.data.find((s) => s.id === spreadId) ?? spreadRows.data.at(-1);
    if (!current) return setPages([]);
    if (current.id !== spreadId) return setSpreadId(current.id);

    const myPage = await supabase.rpc("open_page", { p_spread: current.id });
    const [rows, presence] = await Promise.all([
      supabase.from("book_pages").select("id, author_id, version, through_seq, paused, edited_at, removed_at, body_text").eq("spread_id", current.id),
      supabase.from("page_presence").select("user_id, typing, last_seen").eq("spread_id", current.id),
    ]);
    if (rows.error) return setSaveState("offline");
    const pageRows = rows.data as PageRow[];
    const own = pageRows.find((p) => p.id === myPage.data);

    for (const row of pageRows) {
      const sync = syncFor(row.id);
      const isOwn = row.id === own?.id;
      if (isOwn) mine.current = { id: row.id, paused: row.paused };
      if (row.version > sync.version) sync.receive(await fetchRemote(row.id, sync.version));
      if (isOwn && !loaded.current.has(row.id)) {
        loaded.current.add(row.id);
        // A paused draft and anything not yet confirmed come back after a reload.
        if (row.paused) {
          const draft = await supabase.from("page_drafts").select("yjs_state").eq("page_id", row.id).maybeSingle();
          if (draft.data?.yjs_state) sync.recover(fromHex(draft.data.yjs_state as string));
          setSaveState("paused");
        }
        const kept = localStorage.getItem(storageKey(row.id));
        if (kept) {
          sync.recover(fromBase64(kept));
          void save();
        }
      }
    }

    const seen = presence.data ?? [];
    const now = Math.max(0, ...seen.map((p) => Date.parse(p.last_seen)));
    const view = (member: Member, row: PageRow | undefined, isMine: boolean): PageView => {
      const p = seen.find((s) => s.user_id === row?.author_id);
      const age = p ? now - Date.parse(p.last_seen) : Infinity;
      return {
        username: member.username,
        name: member.display_name,
        mine: isMine,
        pageId: row?.id ?? null,
        text: row ? (row.removed_at ? "" : syncFor(row.id).value) : "",
        paused: row?.paused ?? false,
        edited: Boolean(row?.edited_at),
        removed: Boolean(row?.removed_at),
        online: !isMine && age < 25_000,
        typing: !isMine && Boolean(p?.typing) && age < 7_000,
      };
    };
    // Both lists carry the moment each person joined, which links a name to their page.
    const userOf = (member: Member & { joined_at: string }) =>
      memberIds.data.find((row) => row.joined_at === member.joined_at)?.user_id;
    setPages(
      memberRows.data.map((member: Member & { joined_at: string }) => {
        const isMine = member.username === me;
        const author = isMine ? userId : userOf(member);
        return view(member, pageRows.find((p) => p.author_id === author), isMine);
      }),
    );
    if (own) void refreshOwn(own.id);
  }, [supabase, spaceId, spreadId, me, userId, fetchRemote, refreshOwn, save]);

  // Live signals only prompt a re-read, so lost or reordered messages do no harm.
  useEffect(() => {
    syncs.current.clear();
    loaded.current.clear();
    mine.current = { id: null, paused: false };
    let queued: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let again = false;
    const run = async () => {
      if (running) return void (again = true);
      running = true;
      await refresh().catch(() => setSaveState("offline"));
      running = false;
      if (again) {
        again = false;
        void run();
      }
    };
    const nudge = () => {
      clearTimeout(queued);
      queued = setTimeout(run, 120);
    };
    void run();
    const poll = setInterval(run, 4000);

    const channel = supabase.channel(`book-${spaceId}-${spreadId ?? "none"}`);
    for (const table of ["book_pages", "page_presence", "page_updates"]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table, filter: `space_id=eq.${spaceId}` }, nudge);
    }
    void supabase.realtime.setAuth().then(() => channel.subscribe());

    return () => {
      clearInterval(poll);
      clearTimeout(queued);
      void supabase.removeChannel(channel);
    };
  }, [refresh, supabase, spaceId, spreadId]);

  const beat = useCallback(() => {
    if (!spreadId) return;
    // A Supabase request is only sent once something waits for it, hence the then().
    void supabase
      .rpc("set_presence", { p_spread: spreadId, p_typing: Date.now() < typingUntil.current && !mine.current.paused })
      .then(() => undefined);
  }, [supabase, spreadId]);

  useEffect(() => {
    beat();
    const timer = setInterval(beat, 5000);
    return () => clearInterval(timer);
  }, [beat]);

  const type = useCallback(
    (text: string) => {
      const pageId = mine.current.id;
      if (!pageId) return;
      const sync = syncFor(pageId);
      sync.setValue(text);
      // Kept in this browser until the database confirms it.
      localStorage.setItem(storageKey(pageId), toBase64(sync.snapshot()));
      setPages((current) => current.map((p) => (p.mine ? { ...p, text } : p)));
      typingUntil.current = Date.now() + 6000;
      // Announce at once, then every two seconds while the writing continues.
      if (Date.now() - typingSignal.current > 2000) {
        typingSignal.current = Date.now();
        beat();
      }
      setSaveState("saving");
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => void save(), 350);
    },
    [beat, save],
  );

  const pause = useCallback(async () => {
    const pageId = mine.current.id;
    if (!pageId) return;
    clearTimeout(saveTimer.current);
    await save();
    const { data } = await supabase.rpc("pause_page", { p_page: pageId });
    if (data !== "ok") return setMessage("Could not pause. Please try again.");
    mine.current.paused = true;
    setSaveState("paused");
    setPages((current) => current.map((p) => (p.mine ? { ...p, paused: true } : p)));
    beat();
  }, [save, supabase, beat]);

  const resume = useCallback(async () => {
    const pageId = mine.current.id;
    if (!pageId) return;
    clearTimeout(saveTimer.current);
    const sync = syncFor(pageId);
    for (let attempt = 0; attempt < 3; attempt++) {
      // Merge whatever draft is stored (perhaps from another device) before publishing.
      const draft = await supabase.from("page_drafts").select("yjs_state").eq("page_id", pageId).maybeSingle();
      if (draft.error) break;
      if (draft.data?.yjs_state) sync.recover(fromHex(draft.data.yjs_state as string));
      const kept = await supabase.rpc("save_draft", { p_page: pageId, p_state: toBase64(sync.snapshot()), p_body: sync.value });
      if (kept.error || kept.data !== "ok") break;
      const sent = sync.pending();
      // Content is always sent, so a draft is never dropped without being published.
      const { data, error } = await supabase.rpc("resume_page", { p_page: pageId, p_update: toBase64(sent.update), p_body: sent.body, p_base_version: sync.version });
      if (error) break;
      const result = data[0] as { status: string; version: number };
      if (result.status === "ok") {
        sync.markSaved(result.version, sent);
        mine.current.paused = false;
        localStorage.removeItem(storageKey(pageId));
        setSaveState("saved");
        setPages((current) => current.map((p) => (p.mine ? { ...p, paused: false } : p)));
        return;
      }
      if (result.status === "draft_unpublished") continue;
      if (result.status !== "stale") break;
      sync.receive(await fetchRemote(pageId, sync.version));
    }
    setMessage("Could not resume. Your draft is still saved.");
  }, [supabase, fetchRemote]);

  const newSpread = useCallback(async () => {
    const { data, error } = await supabase.rpc("create_spread", { p_space: spaceId, p_date: new Date().toLocaleDateString("en-CA") });
    if (error) return setMessage("Could not start a new page.");
    setSpreadId(data);
  }, [supabase, spaceId]);

  const remember = useCallback(
    async (add: boolean) => {
      const pageId = mine.current.id;
      if (!pageId) return;
      clearTimeout(saveTimer.current);
      await save();
      const { data } = await supabase.rpc(add ? "add_to_memories" : "remove_from_memories", { p_page: pageId });
      setMessage(data === "ok" ? "" : data === "empty" ? "Write something first." : "That could not be changed.");
      await refreshOwn(pageId);
    },
    [save, supabase, refreshOwn],
  );

  return { access, members, spreads, spreadId, setSpreadId, pages, revisions, consent, saveState, message, type, pause, resume, newSpread, remember };
}
