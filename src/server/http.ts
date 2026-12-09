import 'server-only';
import { AppError, ERROR_MESSAGES, ERROR_STATUS, type ErrorCode } from '../shared/errors';
import { clientKey, RateLimiter } from './rate-limit';

const MINUTE = 60_000;

/** Without a trusted proxy everyone shares one quota, so the shared quota is larger. */
function limiter(perClient: number, windowMs: number) {
  const individual = new RateLimiter(perClient, windowMs);
  const shared = new RateLimiter(perClient * 10, windowMs);
  return (headers: Headers) => {
    const key = clientKey(headers, process.env.TRUST_PROXY === 'true');
    if (!(key === 'global' ? shared : individual).take(key)) throw new AppError('rate_limited');
  };
}

export const limits = {
  stats: limiter(20, MINUTE),
  avatar: limiter(60, MINUTE),
  render: limiter(3, 10 * MINUTE),
};

export function errorResponse(error: unknown): Response {
  const code: ErrorCode = error instanceof AppError ? error.code : 'upstream';
  // The client only gets the generic message; the detail stays in the log.
  if (ERROR_STATUS[code] >= 500) console.error(error);
  return Response.json(
    { error: { code, message: ERROR_MESSAGES[code] } },
    { status: ERROR_STATUS[code] },
  );
}
