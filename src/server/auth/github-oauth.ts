import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { AppError } from '../../shared/errors';
import { requireGithubApp } from '../env';
import { githubQuery } from '../github/client';
import { VIEWER_QUERY } from '../github/queries';
import { readCookie, type Session } from './session';

export const STATE_COOKIE = 'gitasere_oauth';
export const STATE_PATH = '/api/auth/github';
export const STATE_MAX_AGE = 600;
/** GitHub App user tokens last 8 hours. */
const DEFAULT_LIFETIME = 28_800;

const tokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive().default(DEFAULT_LIFETIME),
});
const viewerSchema = z.object({ viewer: z.object({ id: z.string(), login: z.string() }) });

const redirectUri = (siteUrl: string) => new URL('/api/auth/github/callback', siteUrl).href;
const random = () => randomBytes(32).toString('base64url');

/** `fromSetup` marks a visitor GitHub has just sent back from the app's install page. */
export function startLogin(fromSetup: boolean): { url: string; state: string } {
  const app = requireGithubApp();
  const state = random();
  const verifier = random();
  const url = new URL(`${app.GITHUB_OAUTH_URL}/authorize`);
  url.search = new URLSearchParams({
    client_id: app.GITHUB_APP_CLIENT_ID,
    redirect_uri: redirectUri(app.SITE_URL),
    state,
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  }).toString();
  const cookie = `${state}.${verifier}${fromSetup ? '.setup' : ''}`;
  return { url: url.href, state: cookie };
}

export async function completeLogin(
  request: Request,
): Promise<{ session: Session; fromSetup: boolean }> {
  const app = requireGithubApp();
  const params = new URL(request.url).searchParams;
  const [state, verifier, setup] = readCookie(request, STATE_COOKIE)?.split('.') ?? [];
  const code = params.get('code');
  if (!code || !state || !verifier || params.get('state') !== state) {
    throw new AppError('session_expired', 'invalid state');
  }

  const response = await fetch(`${app.GITHUB_OAUTH_URL}/access_token`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: app.GITHUB_APP_CLIENT_ID,
      client_secret: app.GITHUB_APP_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri(app.SITE_URL),
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
    cache: 'no-store',
  }).catch(() => null);
  const token = tokenSchema.safeParse(await response?.json().catch(() => null));
  // The body is never logged: it may carry a token.
  if (!token.success) throw new AppError('upstream', 'token exchange failed');

  const { viewer } = await githubQuery(viewerSchema, VIEWER_QUERY, {}, token.data.access_token);
  const session = {
    token: token.data.access_token,
    login: viewer.login,
    userId: viewer.id,
    expiresAt: Date.now() + token.data.expires_in * 1000,
  };
  return { session, fromSetup: setup === 'setup' };
}
