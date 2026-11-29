/** A minimal browser: keeps cookies and submits the first form of a page. */
export const BASE = "http://localhost:3123";

export function createBrowser() {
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
  async function submit(path: string, fields: Record<string, string>, marker = "") {
    const html = await (await request(path)).text();
    const form = html.match(/<form[\s\S]*?<\/form>/g)?.find((candidate) => candidate.includes(marker));
    if (!form) throw new Error(`No form on ${path}`);
    const body = new FormData();
    for (const [input] of form.matchAll(/<input type="hidden"[^>]*>/g)) {
      const name = input.match(/name="([^"]*)"/)?.[1];
      if (name) body.set(decode(name), decode(input.match(/value="([^"]*)"/)?.[1] ?? ""));
    }
    for (const [name, value] of Object.entries(fields)) body.set(name, value);
    return request(path, { method: "POST", body, headers: { origin: BASE } });
  }

  return { jar, request, submit };
}
