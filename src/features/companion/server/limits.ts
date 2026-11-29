/**
 * Per-person request limits to control cost. Held in memory, so they reset when the
 * server restarts and are per server instance. A database-backed limit comes with
 * the next migration.
 */
const WINDOWS = [
  { ms: 60_000, max: 8 },
  { ms: 86_400_000, max: 100 },
];

const calls = new Map<string, number[]>();

export function allowCall(userId: string, now = Date.now()): boolean {
  const recent = (calls.get(userId) ?? []).filter((at) => now - at < 86_400_000);
  const allowed = WINDOWS.every(({ ms, max }) => recent.filter((at) => now - at < ms).length < max);
  if (allowed) recent.push(now);
  calls.set(userId, recent);
  return allowed;
}
