/**
 * One page as a Yjs document. Changes can arrive in any order, even twice, and the
 * text still comes out the same, so a save never overwrites another device's words.
 */
import * as Y from "yjs";

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
/** Postgres bytea as returned by the API: "\x0a0b..." */
export function fromHex(value: string): Uint8Array {
  const hex = value.startsWith("\\x") ? value.slice(2) : value;
  return Uint8Array.from({ length: hex.length / 2 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16));
}

export type Remote = { version: number; state: Uint8Array | null; updates: Uint8Array[] };

export class PageSync {
  private doc = new Y.Doc();
  private text = this.doc.getText("body");
  /** What the server is known to hold. */
  private published = Y.encodeStateVector(this.doc);
  private edits = 0;
  private saved = 0;
  version = 0;

  get value() {
    return this.text.toString();
  }
  get dirty() {
    return this.edits > this.saved;
  }

  /** Content from the server. */
  receive({ version, state, updates }: Remote) {
    for (const update of [...(state ? [state] : []), ...updates]) Y.applyUpdate(this.doc, update);
    // With no unsent local edits, everything we now hold is on the server.
    if (!this.dirty) this.published = Y.encodeStateVector(this.doc);
    this.version = Math.max(this.version, version);
  }

  /** Text typed here: only the changed middle part is recorded. */
  setValue(next: string) {
    const current = this.value;
    if (next === current) return;
    let start = 0;
    while (start < current.length && start < next.length && current[start] === next[start]) start++;
    let end = 0;
    while (end < current.length - start && end < next.length - start && current[current.length - 1 - end] === next[next.length - 1 - end]) end++;
    this.doc.transact(() => {
      if (current.length - start - end > 0) this.text.delete(start, current.length - start - end);
      if (next.length - start - end > 0) this.text.insert(start, next.slice(start, next.length - end));
    });
    this.edits++;
  }

  /** Unsent words recovered from this browser or from a paused draft. */
  recover(state: Uint8Array) {
    Y.applyUpdate(this.doc, state);
    this.edits++;
  }

  pending() {
    return {
      update: Y.encodeStateAsUpdate(this.doc, this.published),
      vector: Y.encodeStateVector(this.doc),
      body: this.value,
      edits: this.edits,
    };
  }

  markSaved(version: number, sent: { vector: Uint8Array; edits: number }) {
    this.version = version;
    this.published = sent.vector;
    this.saved = sent.edits;
  }

  snapshot() {
    return Y.encodeStateAsUpdate(this.doc);
  }
}

export type SaveStatus = "ok" | "stale" | "paused" | "not_allowed" | "rate_limited" | "invalid" | "offline";

export type PageApi = {
  save(update: string, body: string, baseVersion: number): Promise<{ status: SaveStatus; version: number | null }>;
  fetchSince(version: number): Promise<Remote>;
};

/** Sends unsent words. If another device saved first, merges its words and tries again. */
export async function flush(page: PageSync, api: PageApi, attempts = 4): Promise<SaveStatus> {
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (!page.dirty) return "ok";
    const sent = page.pending();
    const result = await api.save(toBase64(sent.update), sent.body, page.version);
    if (result.status === "ok" && result.version !== null) {
      page.markSaved(result.version, sent);
      continue; // anything typed while saving goes next
    }
    if (result.status !== "stale") return result.status;
    page.receive(await api.fetchSince(page.version));
  }
  return page.dirty ? "stale" : "ok";
}
