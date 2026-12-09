import 'server-only';
import { z } from 'zod';
import { AppError } from '../../shared/errors';
import { githubEnv } from '../env';

const responseSchema = z.object({
  data: z.unknown().optional(),
  errors: z.array(z.object({ type: z.string().optional(), message: z.string() })).optional(),
});

const TIMEOUT_MS = 20_000;

export async function githubQuery<T>(
  schema: z.ZodType<T>,
  query: string,
  variables: Record<string, unknown>,
  /** A signed-in user's token. Without it the shared, public-only token is used. */
  userToken?: string,
  /** Accepts partial data when some node is gone or off limits, and reports it here. */
  onUnavailable?: () => void,
): Promise<T> {
  const { GITHUB_TOKEN, GITHUB_API_URL } = githubEnv();

  const request = () =>
    fetch(GITHUB_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${userToken ?? GITHUB_TOKEN}`,
        'Content-Type': 'application/json',
        'User-Agent': 'gitasere',
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    }).catch(() => null);

  let response = await request();
  // GitHub returns occasional 502/504 on heavy queries: retry once.
  if (!response || response.status >= 502) response = await request();
  if (!response) throw new AppError('upstream', 'no response');

  if (response.status === 401) {
    throw new AppError(userToken ? 'session_expired' : 'misconfigured', 'token rejected');
  }
  if (response.status === 403 || response.status === 429) throw new AppError('rate_limited');
  if (!response.ok) throw new AppError('upstream', `HTTP ${response.status}`);

  const body = responseSchema.safeParse(await response.json().catch(() => null));
  if (!body.success) throw new AppError('upstream', 'unreadable response');

  const { errors, data } = body.data;
  const isPartial =
    !!onUnavailable &&
    !!data &&
    !!errors?.length &&
    errors.every((error) => error.type === 'NOT_FOUND' || error.type === 'FORBIDDEN');
  if (isPartial) onUnavailable();
  else if (errors?.length) {
    if (errors.some((error) => error.type === 'RATE_LIMITED')) throw new AppError('rate_limited');
    if (errors.some((error) => error.type === 'NOT_FOUND')) throw new AppError('user_not_found');
    throw new AppError('upstream', errors.map((error) => error.message).join('; '));
  }

  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new AppError('upstream', z.prettifyError(parsed.error));
  return parsed.data;
}
