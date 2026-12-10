import { completeLogin, STATE_COOKIE, STATE_PATH } from '../../../../../server/auth/github-oauth';
import { SESSION_COOKIE, sealSession, serializeCookie } from '../../../../../server/auth/session';
import { installUrl, requireGithubApp } from '../../../../../server/env';
import { listInstallations } from '../../../../../server/github/fetch-private-activity';
import { errorResponse } from '../../../../../server/http';

/** A failed check does not fail the sign-in: the recap page asks to install the app too. */
async function needsInstall(token: string): Promise<boolean> {
  try {
    return (await listInstallations(token)).length === 0;
  } catch (error) {
    console.warn('Installation check failed:', error instanceof Error ? error.message : error);
    return false;
  }
}

export async function GET(request: Request) {
  try {
    const app = requireGithubApp();
    const headers = new Headers({ 'Cache-Control': 'no-store' });
    headers.append(
      'Set-Cookie',
      serializeCookie(STATE_COOKIE, '', { maxAge: 0, path: STATE_PATH }),
    );
    let target = new URL('/mi-resumen', app.SITE_URL);
    try {
      const { session, fromSetup } = await completeLogin(request);
      const maxAge = Math.floor((session.expiresAt - Date.now()) / 1000);
      const value = sealSession(session, app.SESSION_SECRET);
      headers.append('Set-Cookie', serializeCookie(SESSION_COOKIE, value, { maxAge }));
      // Never straight back to the install page they came from: an organization installation
      // that waits for approval would loop.
      if (!fromSetup && (await needsInstall(session.token))) {
        target = new URL(installUrl(app.GITHUB_APP_SLUG));
      }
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
