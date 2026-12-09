import { redirect } from 'next/navigation';
import { parseUsername } from '../../stats/parse-username';

/**
 * Where the home form lands when it is sent before its JavaScript arrives, which on a slow
 * connection takes seconds.
 */
export function GET(request: Request) {
  const username = parseUsername(new URL(request.url).searchParams.get('username'));
  redirect(username === null ? '/' : `/u/${username}`);
}
