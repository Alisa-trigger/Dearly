/**
 * Slows down repeated attempts. Held in memory, so it is per server instance and resets
 * when the server restarts: a first line of defence, with Supabase's own limits behind it.
 */
const attempts = new Map<string, number[]>();

export function attemptAllowed(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const recent = (attempts.get(key) ?? []).filter((at) => now - at < windowMs);
  const allowed = recent.length < max;
  if (allowed) recent.push(now);
  attempts.set(key, recent);
  return allowed;
}
