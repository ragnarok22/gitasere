import { describe, expect, it, vi } from 'vitest';
import { TtlCache } from '../../src/server/cache';
import { clientKey, RateLimiter } from '../../src/server/rate-limit';

describe('TtlCache', () => {
  it('reuses the value until it expires', async () => {
    const cache = new TtlCache<number>(1000, 10);
    const load = vi.fn(async () => 1);
    await cache.get('a', load, 0);
    await cache.get('a', load, 999);
    expect(load).toHaveBeenCalledTimes(1);
    await cache.get('a', load, 1001);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not cache errors', async () => {
    const cache = new TtlCache<number>(1000, 10);
    await expect(cache.get('a', async () => Promise.reject(new Error('boom')))).rejects.toThrow();
    await expect(cache.get('a', async () => 2)).resolves.toBe(2);
  });

  it('evicts the oldest entry when full', async () => {
    const cache = new TtlCache<number>(1000, 1);
    const load = vi.fn(async () => 1);
    await cache.get('a', load, 0);
    await cache.get('b', load, 0);
    await cache.get('a', load, 0);
    expect(load).toHaveBeenCalledTimes(3);
  });
});

describe('RateLimiter', () => {
  it('blocks at the limit and resets with the window', () => {
    const limiter = new RateLimiter(2, 1000);
    expect([limiter.take('ip', 0), limiter.take('ip', 1), limiter.take('ip', 2)]).toEqual([
      true,
      true,
      false,
    ]);
    expect(limiter.take('ip', 1000)).toBe(true);
  });

  it('only trusts X-Forwarded-For behind a trusted proxy', () => {
    const headers = new Headers({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' });
    expect(clientKey(headers, false)).toBe('global');
    expect(clientKey(headers, true)).toBe('2.2.2.2');
  });
});
