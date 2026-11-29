import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { flush, fromBase64, fromHex, PageSync, toBase64, type PageApi } from "./page-sync";

/** A stand-in server with the same version rule as save_page. */
function server() {
  const updates: Uint8Array[] = [];
  let body = "";
  const api: PageApi = {
    save: async (update, text, base) => {
      if (base !== updates.length) return { status: "stale", version: updates.length };
      updates.push(fromBase64(update));
      body = text;
      return { status: "ok", version: updates.length };
    },
    fetchSince: async (version) => ({ version: updates.length, state: null, updates: updates.slice(version) }),
  };
  const read = () => {
    const doc = new Y.Doc();
    for (const update of updates) Y.applyUpdate(doc, update);
    return doc.getText("body").toString();
  };
  return { api, read, body: () => body, count: () => updates.length };
}

describe("page sync", () => {
  it("saves typing, including deletions", async () => {
    const { api, read } = server();
    const page = new PageSync();
    page.setValue("Today we went to Monal");
    expect(await flush(page, api)).toBe("ok");
    page.setValue("Today we went to Murree");
    await flush(page, api);
    page.setValue("Today we went");
    await flush(page, api);
    expect(read()).toBe("Today we went");
    expect(page.dirty).toBe(false);
  });

  it("merges two devices of one writer instead of overwriting", async () => {
    const { api, read, body } = server();
    const laptop = new PageSync();
    const phone = new PageSync();
    laptop.setValue("Hello. ");
    await flush(laptop, api);
    phone.receive(await api.fetchSince(0));
    laptop.setValue("Hello. From the laptop. ");
    phone.setValue("Hello. From the phone.");
    await flush(laptop, api);
    await flush(phone, api);
    expect(read()).toContain("From the laptop.");
    expect(read()).toContain("From the phone.");
    expect(body()).toBe(read());
  });

  it("keeps unsent words when saving fails, and recovers them after a reload", async () => {
    const { api, read } = server();
    const page = new PageSync();
    page.setValue("typed while offline");
    expect(await flush(page, { ...api, save: async () => ({ status: "offline", version: null }) })).toBe("offline");
    expect(page.dirty).toBe(true);

    const reloaded = new PageSync();
    reloaded.receive(await api.fetchSince(0));
    reloaded.recover(page.snapshot());
    expect(reloaded.value).toBe("typed while offline");
    await flush(reloaded, api);
    expect(read()).toBe("typed while offline");
  });

  it("sends what was typed while a save was in progress", async () => {
    const { api, read } = server();
    const page = new PageSync();
    page.setValue("one");
    const slow: PageApi = {
      ...api,
      save: async (...args) => {
        if (page.value === "one") page.setValue("one two");
        return api.save(...args);
      },
    };
    await flush(page, slow);
    expect(read()).toBe("one two");
  });

  it("ignores the same change arriving twice, and decodes both encodings", async () => {
    const { api } = server();
    const writer = new PageSync();
    writer.setValue("é 🌧️");
    await flush(writer, api);
    const reader = new PageSync();
    const remote = await api.fetchSince(0);
    reader.receive(remote);
    reader.receive(remote);
    expect(reader.value).toBe("é 🌧️");
    const bytes = new Uint8Array([0, 15, 255]);
    expect(fromHex("\\x000fff")).toEqual(bytes);
    expect(fromBase64(toBase64(bytes))).toEqual(bytes);
  });
});
