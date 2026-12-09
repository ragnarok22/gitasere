import { SESSION_COOKIE, serializeCookie } from '../../../../server/auth/session';

export async function POST() {
  return new Response(null, {
    status: 303,
    headers: {
      Location: '/',
      'Set-Cookie': serializeCookie(SESSION_COOKIE, '', { maxAge: 0 }),
      'Cache-Control': 'no-store',
    },
  });
}
