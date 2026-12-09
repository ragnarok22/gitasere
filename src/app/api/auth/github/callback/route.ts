import { completeLogin, STATE_COOKIE, STATE_PATH } from '../../../../../server/auth/github-oauth';
import { SESSION_COOKIE, sealSession, serializeCookie } from '../../../../../server/auth/session';
import { requireGithubApp } from '../../../../../server/env';
import { errorResponse } from '../../../../../server/http';

export async function GET(request: Request) {
  try {
    const app = requireGithubApp();
    const headers = new Headers({ 'Cache-Control': 'no-store' });
    headers.append(
      'Set-Cookie',
      serializeCookie(STATE_COOKIE, '', { maxAge: 0, path: STATE_PATH }),
    );
    const target = new URL('/mi-resumen', app.SITE_URL);
    try {
      const session = await completeLogin(request);
      const maxAge = Math.floor((session.expiresAt - Date.now()) / 1000);
      const value = sealSession(session, app.SESSION_SECRET);
      headers.append('Set-Cookie', serializeCookie(SESSION_COOKIE, value, { maxAge }));
    } catch (error) {
      // A cancelled or stale sign-in goes back to the page, which offers to try again.
      console.warn('Sign-in failed:', error instanceof Error ? error.message : error);
      target.searchParams.set('error', '1');
    }
    headers.set('Location', target.href);
    return new Response(null, { status: 302, headers });
  } catch (error) {
    return errorResponse(error);
  }
}
