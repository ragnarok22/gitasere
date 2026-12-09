/** Fake GitHub for tests: no token, no network, fixed data. */
import { createServer } from 'node:http';
import { wrappedPeriod } from '../../src/stats/year';

const PORT = Number(process.env.MOCK_PORT ?? 4010);
/** How the app reaches this server (differs when the app runs inside Docker). */
const ORIGIN = process.env.MOCK_ORIGIN ?? `http://localhost:${PORT}`;
const { year } = wrappedPeriod(new Date());
const avatar = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk6PhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

// Commits per active day for each test user.
const users: Record<string, number> = { busy: 12, quiet: 1, idle: 0 };

function commitsFor(login: string, from: string) {
  const perDay = users[login] ?? 0;
  const month = from.slice(5, 7);
  const days = login === 'busy' ? 20 : from.startsWith(`${year}-01`) ? 3 : 0;
  if (perDay === 0 || days === 0) return [];
  const repository = (id: string, isPrivate: boolean) => ({
    repository: {
      id: `${login}-${id}`,
      nameWithOwner: `${login}/${id}`,
      isPrivate,
      visibility: isPrivate ? 'PRIVATE' : 'PUBLIC',
    },
    contributions: {
      pageInfo: { hasNextPage: false },
      nodes: Array.from({ length: days }, (_, day) => ({
        occurredAt: `${year}-${month}-${String(day + 1).padStart(2, '0')}T08:00:00Z`,
        commitCount: perDay,
      })),
    },
  });
  return [repository('open', false), repository('secret', true)];
}

function answer(query: string, variables: Record<string, string> & { ids?: string[] }) {
  const login = variables.login?.toLowerCase() ?? '';
  const name = /query (\w+)/.exec(query)?.[1];
  if (name === 'Owner') {
    if (login === 'company') {
      return { repositoryOwner: owner('Organization', login) };
    }
    return { repositoryOwner: login in users ? owner('User', login) : null };
  }
  if (name === 'Commits') {
    const groups = commitsFor(login, variables.from ?? '');
    return {
      user: {
        contributionsCollection: {
          commitContributionsByRepository: groups,
        },
      },
    };
  }
  if (name === 'Viewer') return { viewer: { id: 'U_quiet', login: 'quiet' } };
  if (name === 'PrivateRepositories') {
    const days = ['02', '03', '03'].map((day) => ({ authoredDate: `${year}-01-${day}T08:00:00Z` }));
    return {
      nodes: (variables.ids ?? []).map((id) => ({
        id,
        isPrivate: true,
        visibility: 'PRIVATE',
        languages: { edges: [{ size: 100, node: { name: 'Go', color: '#00add8' } }] },
        defaultBranchRef: {
          target: { history: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: days } },
        },
      })),
    };
  }
  if (name === 'Languages') {
    return {
      nodes: (variables.ids ?? []).map((id) => ({
        id,
        languages: { edges: [{ size: 100, node: { name: 'TypeScript', color: '#3178c6' } }] },
      })),
    };
  }
  const count = variables.pullRequests?.includes('author:busy') ? 42 : 0;
  return { pullRequests: { issueCount: count }, issues: { issueCount: count } };
}

function owner(type: string, login: string) {
  return {
    __typename: type,
    login,
    name: 'Test Person',
    avatarUrl: `${ORIGIN}/avatar.png`,
  };
}

createServer((request, response) => {
  const url = new URL(request.url ?? '/', ORIGIN);
  // The sign-in page of GitHub, approving right away.
  if (url.pathname === '/login/oauth/authorize') {
    const back = new URL(url.searchParams.get('redirect_uri') ?? '');
    back.searchParams.set('code', 'good');
    back.searchParams.set('state', url.searchParams.get('state') ?? '');
    response.writeHead(302, { Location: back.href }).end();
    return;
  }
  const rest = url.pathname.startsWith('/rest/')
    ? url.pathname.endsWith('/repositories')
      ? {
          repositories: [
            { node_id: 'R_hidden', private: true, fork: false, pushed_at: `${year}-01-03` },
          ],
        }
      : { installations: [{ id: 1 }] }
    : url.pathname === '/login/oauth/access_token'
      ? { access_token: 'token-de-usuario', expires_in: 28800 }
      : null;
  if (rest) {
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(rest));
    return;
  }
  if (request.method === 'GET') {
    const isAvatar = request.url === '/avatar.png';
    response.writeHead(200, { 'Content-Type': isAvatar ? 'image/png' : 'text/plain' });
    response.end(isAvatar ? avatar : 'ok');
    return;
  }
  let body = '';
  request.on('data', (chunk) => {
    body += chunk;
  });
  request.on('end', () => {
    const { query, variables } = JSON.parse(body);
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ data: answer(query, variables) }));
  });
}).listen(PORT);
