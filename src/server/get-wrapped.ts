import 'server-only';
import { AppError } from '../shared/errors';
import { computeStats } from '../stats/compute-stats';
import { mergeActivity } from '../stats/merge-activity';
import type { WrappedStats } from '../stats/schema';
import { usernameSchema } from '../stats/username';
import { wrappedPeriod } from '../stats/year';
import type { Session } from './auth/session';
import { TtlCache } from './cache';
import { fetchActivity, fetchOwner } from './github/fetch-activity';
import { fetchPrivateActivity } from './github/fetch-private-activity';

const HOUR = 3_600_000;
const statsCache = new TtlCache<WrappedStats>(HOUR, 500);
const ownerCache = new TtlCache<Awaited<ReturnType<typeof fetchOwner>>>(HOUR, 500);

export function parseUsername(value: unknown): string {
  const parsed = usernameSchema.safeParse(value);
  if (!parsed.success) throw new AppError('invalid_username');
  return parsed.data.toLowerCase();
}

export function getWrapped(username: string, now = new Date()): Promise<WrappedStats> {
  const period = wrappedPeriod(now);
  return statsCache.get(`${username}:${period.year}`, async () =>
    computeStats(await fetchActivity(username, period), period),
  );
}

/** Kept apart from the public cache, and keyed by session so a new sign-in reads fresh data. */
const privateCache = new TtlCache<WrappedStats>(HOUR / 12, 200);

export function getPrivateWrapped(session: Session, now = new Date()): Promise<WrappedStats> {
  const period = wrappedPeriod(now);
  const key = `${session.userId}:${session.expiresAt}:${period.year}`;
  return privateCache.get(key, async () => {
    const [open, hidden] = await Promise.all([
      fetchActivity(parseUsername(session.login), period),
      fetchPrivateActivity(session, period),
    ]);
    return computeStats(mergeActivity(open, hidden), period, { includePrivate: true });
  });
}

const AVATAR_HOST = 'avatars.githubusercontent.com';
const MAX_AVATAR_BYTES = 2_000_000;

export async function getAvatar(username: string): Promise<{ type: string; data: ArrayBuffer }> {
  const { avatarUrl } = await ownerCache.get(username, () => fetchOwner(username));
  const url = new URL(avatarUrl);
  // The URL comes from GitHub; in tests it may point at the mock server.
  const mockUrl = process.env.GITHUB_API_URL;
  let mockHost: string | undefined;
  try {
    if (mockUrl) mockHost = new URL(mockUrl).host;
  } catch {
    // An invalid override does not add an allowed host.
  }
  if (url.host !== AVATAR_HOST && url.host !== mockHost) throw new AppError('upstream', url.host);

  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) }).catch(() => null);
  const type = response?.headers.get('content-type') ?? '';
  if (!response?.ok || !type.startsWith('image/')) throw new AppError('upstream', 'avatar');
  const data = await response.arrayBuffer();
  if (data.byteLength > MAX_AVATAR_BYTES) throw new AppError('upstream', 'avatar too large');
  return { type, data };
}
