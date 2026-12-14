// In-memory sliding-window limiter. It protects the shared model quota from one user (or a loop).
// It resets when the server restarts, which is fine for a demo; use Redis or similar later.

const hits = new Map<string, number[]>();

/** Returns 0 if allowed (and records the hit), else the seconds to wait. */
export function rateLimit(key: string, max: number, windowMs: number): number {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return Math.ceil((recent[0] + windowMs - now) / 1000);
  }
  recent.push(now);
  hits.set(key, recent);
  return 0;
}
