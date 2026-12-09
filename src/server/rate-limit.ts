/** In-memory fixed window. Enough for a single instance. */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  take(key: string, now = Date.now()): boolean {
    if (this.hits.size > 10_000) {
      for (const [stored, entry] of this.hits) {
        if (entry.resetAt <= now) this.hits.delete(stored);
      }
    }
    const entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    if (entry.count >= this.limit) return false;
    entry.count++;
    return true;
  }
}

/**
 * Without a trusted proxy there is no reliable way to know the IP (the client sets the headers),
 * so everyone shares the same quota.
 */
export function clientKey(headers: Headers, trustProxy: boolean): string {
  if (!trustProxy) return 'global';
  return headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'global';
}
