import {
  STATE_COOKIE,
  STATE_MAX_AGE,
  STATE_PATH,
  startLogin,
} from '../../../../server/auth/github-oauth';
import { serializeCookie } from '../../../../server/auth/session';
import { errorResponse } from '../../../../server/http';

export async function GET(request: Request) {
  try {
    // This is also the app's Setup URL: GitHub adds `setup_action` when coming from the install page.
    const fromSetup = new URL(request.url).searchParams.has('setup_action');
    const { url, state } = startLogin(fromSetup);
    const cookie = serializeCookie(STATE_COOKIE, state, {
      maxAge: STATE_MAX_AGE,
      path: STATE_PATH,
    });
    return new Response(null, {
      status: 302,
      headers: { Location: url, 'Set-Cookie': cookie, 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
