import { writeFile } from 'node:fs/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as callback } from '../../src/app/api/auth/github/callback/route';
import { GET as login } from '../../src/app/api/auth/github/route';
import { POST as logout } from '../../src/app/api/auth/logout/route';
import { GET as status } from '../../src/app/api/auth/status/route';
import { GET as getMyStats } from '../../src/app/api/me/stats/route';
import { POST as postFile } from '../../src/app/api/renders/[id]/file/route';
import { GET as getRender } from '../../src/app/api/renders/[id]/route';
import { POST as postRender } from '../../src/app/api/renders/route';
import { GET as getStats } from '../../src/app/api/stats/[username]/route';
import { openSession, type Session, sealSession } from '../../src/server/auth/session';
import { fetchPrivateActivity } from '../../src/server/github/fetch-private-activity';
import { renderQueue } from '../../src/server/render-service';
import { mergeActivity } from '../../src/stats/merge-activity';
import type { RawActivity } from '../../src/stats/raw-activity';
import { wrappedPeriod } from '../../src/stats/year';

vi.mock('../../src/server/render-video', () => ({
  renderVideo: vi.fn(async (_props: unknown, output: string) => writeFile(output, 'mp4')),
}));

const SECRET = 'a-session-secret-of-at-least-32-characters';
const period = wrappedPeriod(new Date());
const { year } = period;
const SITE = 'http://gitasere.test';

let nextUser = 0;
const session = (overrides: Partial<Session> = {}): Session => {
  nextUser++;
  return {
    token: 'user-token',
    login: 'Asere',
    userId: `U_${nextUser}`,
    expiresAt: Date.now() + 3_600_000,
    ...overrides,
  };
};
const signedIn = (value: Session, url = `${SITE}/api/me/stats`, init: RequestInit = {}) =>
  new Request(url, {
    ...init,
    headers: { cookie: `gitasere_session=${sealSession(value, SECRET)}` },
  });

const repository = (id: string, extra: object = {}) => ({
  node_id: id,
  private: true,
  fork: false,
  pushed_at: `${year}-01-20T00:00:00Z`,
  ...extra,
});

const history = (dates: string[], endCursor: string | null = null) => ({
  pageInfo: { hasNextPage: endCursor !== null, endCursor },
  nodes: dates.map((date) => ({ authoredDate: `${year}-01-${date}T10:00:00Z` })),
});

type Call = { url: string; token: string; query?: string; variables?: Record<string, unknown> };

function mockGitHub(options: { installations?: number[]; repositories?: object[] } = {}) {
  const { installations = [7], repositories = [repository('R_secret')] } = options;
  const calls: Call[] = [];
  vi.stubGlobal('fetch', async (input: URL | string, init: RequestInit = {}) => {
    const url = String(input);
    const token = String(new Headers(init.headers).get('authorization')).replace('Bearer ', '');
    const call: Call = { url, token };
    calls.push(call);
    if (url.endsWith('/login/oauth/access_token')) {
      const { code } = JSON.parse(init.body as string);
      return code === 'good'
        ? Response.json({ access_token: 'user-token', expires_in: 28800 })
        : Response.json({ error: 'bad_verification_code' });
    }
    if (url.includes('/user/installations/')) {
      const page = Number(new URL(url).searchParams.get('page'));
      return Response.json({ repositories: repositories.slice((page - 1) * 100, page * 100) });
    }
    if (url.includes('/user/installations')) {
      return Response.json({ installations: installations.map((id) => ({ id })) });
    }
    if (!init.body) return new Response('image', { headers: { 'content-type': 'image/png' } });

    const body = JSON.parse(init.body as string);
    Object.assign(call, body);
    const { query, variables } = body;
    const name = /query (\w+)/.exec(query)?.[1];
    if (name === 'Viewer')
      return Response.json({ data: { viewer: { id: 'U_me', login: 'Asere' } } });
    if (name === 'Owner') {
      return Response.json({
        data: {
          repositoryOwner: {
            __typename: 'User',
            login: 'Asere',
            name: null,
            avatarUrl: 'https://avatars.githubusercontent.com/u/1',
          },
        },
      });
    }
    if (name === 'Commits') {
      return Response.json({
        data: { user: { contributionsCollection: { commitContributionsByRepository: [] } } },
      });
    }
    if (name === 'PrivateRepositories') {
      return Response.json({
        data: {
          nodes: (variables.ids as string[]).map((id) => ({
            id,
            isPrivate: true,
            visibility: 'PRIVATE',
            languages: { edges: [{ size: 10, node: { name: 'Go', color: null } }] },
            defaultBranchRef: { target: { history: history(['02', '02'], 'next') } },
          })),
        },
      });
    }
    if (name === 'PrivateHistory') {
      return Response.json({
        data: { node: { defaultBranchRef: { target: { history: history(['02', '03']) } } } },
      });
    }
    const isPrivate = String(variables.pullRequests).includes('-is:public');
    const issueCount = isPrivate ? 5 : 2;
    return Response.json({ data: { pullRequests: { issueCount }, issues: { issueCount } } });
  });
  return calls;
}

beforeEach(() => {
  vi.stubEnv('GITHUB_TOKEN', 'shared-token');
  vi.stubEnv('GITHUB_APP_CLIENT_ID', 'client-id');
  vi.stubEnv('GITHUB_APP_CLIENT_SECRET', 'client-secret');
  vi.stubEnv('GITHUB_APP_SLUG', 'gitasere-test');
  vi.stubEnv('SESSION_SECRET', SECRET);
  vi.stubEnv('SITE_URL', SITE);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('session cookie', () => {
  it('opens what it sealed and hides the token', () => {
    const value = session();
    const sealed = sealSession(value, SECRET);
    expect(sealed).not.toContain('user-token');
    expect(openSession(sealed, SECRET)).toEqual(value);
  });

  it('rejects tampering, another secret, expiry and garbage', () => {
    const sealed = sealSession(session(), SECRET);
    const [iv, tag, data = ''] = sealed.split('.');
    const flipped = `${data.startsWith('A') ? 'B' : 'A'}${data.slice(1)}`;
    expect(openSession(`${iv}.${tag}.${flipped}`, SECRET)).toBeNull();
    expect(openSession(sealed, `${SECRET}!`)).toBeNull();
    expect(openSession(sealSession(session({ expiresAt: 1 }), SECRET), SECRET)).toBeNull();
    expect(openSession('nope', SECRET)).toBeNull();
  });
});

describe('sign in', () => {
  async function start() {
    const response = await login(new Request(`${SITE}/api/auth/github`));
    const location = new URL(response.headers.get('location') ?? '');
    const cookie = response.headers.getSetCookie()[0] ?? '';
    return { response, location, cookie };
  }

  it('sends the visitor to GitHub with state and PKCE', async () => {
    const { response, location, cookie } = await start();
    expect(response.status).toBe(302);
    expect(location.origin + location.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(location.searchParams.get('redirect_uri')).toBe(`${SITE}/api/auth/github/callback`);
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');
    expect(cookie).toContain(location.searchParams.get('state'));
    expect(cookie).toMatch(/HttpOnly; SameSite=Lax/);
  });

  it('creates the session only when the state matches', async () => {
    mockGitHub();
    const { location, cookie } = await start();
    const state = location.searchParams.get('state');
    const back = (query: string) =>
      callback(
        new Request(`${SITE}/api/auth/github/callback?${query}`, {
          headers: { cookie: cookie.split(';')[0] ?? '' },
        }),
      );

    const ok = await back(`code=good&state=${state}`);
    expect(ok.headers.get('location')).toBe(`${SITE}/mi-resumen`);
    const set = ok.headers.getSetCookie().find((c) => c.startsWith('gitasere_session=')) ?? '';
    expect(openSession(set.split(';')[0]?.split('=')[1] ?? '', SECRET)).toMatchObject({
      token: 'user-token',
      login: 'Asere',
      userId: 'U_me',
    });

    for (const query of ['code=good&state=forged', `code=bad&state=${state}`, `state=${state}`]) {
      const failed = await back(query);
      expect(failed.headers.get('location')).toBe(`${SITE}/mi-resumen?error=1`);
      expect(failed.headers.getSetCookie().join()).not.toContain('gitasere_session=');
    }
  });

  /** Signs in through both routes and returns where the visitor ends up. */
  async function landing(query = '') {
    const started = await login(new Request(`${SITE}/api/auth/github${query}`));
    const state = new URL(started.headers.get('location') ?? '').searchParams.get('state');
    const cookie = started.headers.getSetCookie()[0]?.split(';')[0] ?? '';
    const done = await callback(
      new Request(`${SITE}/api/auth/github/callback?code=good&state=${state}`, {
        headers: { cookie },
      }),
    );
    expect(done.headers.getSetCookie().join()).toContain('gitasere_session=');
    return done.headers.get('location');
  }

  it('goes straight on to choosing repositories when the app is not installed', async () => {
    mockGitHub({ installations: [] });
    expect(await landing()).toBe('https://github.com/apps/gitasere-test/installations/new');
  });

  it('shows the recap once the app is installed', async () => {
    mockGitHub();
    expect(await landing()).toBe(`${SITE}/mi-resumen`);
    expect(await landing('?installation_id=7&setup_action=install')).toBe(`${SITE}/mi-resumen`);
  });

  it('does not send back to GitHub someone who just came from there', async () => {
    // An organization installation that still waits for an admin leaves nothing installed.
    mockGitHub({ installations: [] });
    expect(await landing('?setup_action=request')).toBe(`${SITE}/mi-resumen`);
  });

  it('still signs in when the installations cannot be checked', async () => {
    mockGitHub({ installations: [] });
    const mocked = globalThis.fetch;
    vi.stubGlobal('fetch', async (url: URL | string, init: RequestInit) =>
      String(url).includes('/user/installations')
        ? new Response('', { status: 500 })
        : mocked(url, init),
    );
    expect(await landing()).toBe(`${SITE}/mi-resumen`);
  });

  it('signs out by clearing the cookie', async () => {
    const response = await logout();
    expect(response.status).toBe(303);
    expect(response.headers.getSetCookie()[0]).toMatch(/^gitasere_session=;.*Max-Age=0/);
  });

  it('says which variable is wrong when the setup is incomplete', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv('SITE_URL', '');
    await status();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('SITE_URL'));
    expect(warn.mock.calls.join()).not.toContain('client-secret');
    warn.mockRestore();
  });

  it('is disabled without a configured GitHub App', async () => {
    expect(await (await status()).json()).toEqual({
      enabled: true,
      installUrl: 'https://github.com/apps/gitasere-test/installations/new',
    });
    vi.stubEnv('SESSION_SECRET', 'short');
    expect(await (await status()).json()).toEqual({ enabled: false, installUrl: null });
    expect((await login(new Request(`${SITE}/api/auth/github`))).status).toBe(500);
  });
});

describe('private activity', () => {
  it('counts each commit per day and never asks for repository names', async () => {
    const calls = mockGitHub();
    const raw = await fetchPrivateActivity(session(), period);
    expect(raw.commitDays).toEqual([
      { repositoryId: 'R_secret', occurredAt: `${year}-01-02T00:00:00Z`, commitCount: 3 },
      { repositoryId: 'R_secret', occurredAt: `${year}-01-03T00:00:00Z`, commitCount: 1 },
    ]);
    expect(raw).toMatchObject({ pullRequests: 5, issues: 5, isPartial: false });
    expect(raw.repositories[0]).toMatchObject({ nameWithOwner: '', isPrivate: true });
    expect(calls.every((call) => call.token === 'user-token')).toBe(true);
    for (const call of calls) expect(call.query ?? '').not.toMatch(/nameWithOwner|\bname\b.*url/);
  });

  it('skips public, forked and stale repositories, reading every page', async () => {
    const calls = mockGitHub({
      repositories: [
        ...Array.from({ length: 100 }, (_, i) => repository(`public${i}`, { private: false })),
        repository('fork', { fork: true }),
        repository('stale', { pushed_at: `${year - 1}-12-01T00:00:00Z` }),
        repository('empty', { pushed_at: null }),
        repository('kept'),
      ],
    });
    const raw = await fetchPrivateActivity(session(), period);
    expect(raw.repositories.map((repo) => repo.id)).toEqual(['kept']);
    expect(calls.filter((call) => call.url.includes('/installations/7/'))).toHaveLength(2);
  });

  it.each(['NOT_FOUND', 'FORBIDDEN'])(
    'keeps the rest when one repository answers %s',
    async (type) => {
      mockGitHub({ repositories: [repository('gone'), repository('kept')] });
      const mocked = globalThis.fetch;
      vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
        const response = await mocked(url, init);
        const query = String(init?.body ?? '');
        const errors = [{ type, message: 'unavailable' }];
        if (query.includes('query PrivateRepositories')) {
          const { data } = await response.json();
          return Response.json({ data: { nodes: [null, data.nodes[1]] }, errors });
        }
        if (query.includes('query PrivateHistory')) {
          return Response.json({ data: { node: null }, errors });
        }
        return response;
      });
      const raw = await fetchPrivateActivity(session(), period);
      expect(raw.repositories.map((repo) => repo.id)).toEqual(['kept']);
      expect(raw.commitDays).toEqual([
        { repositoryId: 'kept', occurredAt: `${year}-01-02T00:00:00Z`, commitCount: 2 },
      ]);
      expect(raw.isPartial).toBe(true);
    },
  );

  it('asks to install the app when there is no installation', async () => {
    mockGitHub({ installations: [] });
    await expect(fetchPrivateActivity(session(), period)).rejects.toMatchObject({
      code: 'not_installed',
    });
  });

  it('reports an expired token as an expired session', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 401 }));
    await expect(fetchPrivateActivity(session(), period)).rejects.toMatchObject({
      code: 'session_expired',
    });
  });

  it('merges public and private activity', () => {
    const raw = (id: string, extra: Partial<RawActivity>): RawActivity => ({
      login: id,
      name: null,
      repositories: [],
      commitDays: [{ repositoryId: id, occurredAt: `${year}-01-01`, commitCount: 1 }],
      pullRequests: 2,
      issues: null,
      isPartial: false,
      ...extra,
    });
    const merged = mergeActivity(
      raw('public', {}),
      raw('private', { pullRequests: 3, issues: 4, isPartial: true }),
    );
    expect(merged).toMatchObject({
      login: 'public',
      pullRequests: 5,
      issues: null,
      isPartial: true,
    });
    expect(merged.commitDays).toHaveLength(2);
    expect(mergeActivity(raw('a', {}), raw('b', { pullRequests: null })).pullRequests).toBe(2);
  });
});

describe('private recap API', () => {
  it('needs a session', async () => {
    const response = await getMyStats(new Request(`${SITE}/api/me/stats`));
    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(await response.json()).toMatchObject({ error: { code: 'session_expired' } });
  });

  it('adds private commits without leaking them into the public recap', async () => {
    mockGitHub();
    const response = await getMyStats(signedIn(session()));
    expect(response.headers.get('cache-control')).toBe('private, no-store');
    expect(await response.json()).toMatchObject({
      includesPrivate: true,
      totalCommits: 4,
      pullRequests: 7,
      topRepos: [{ name: 'Repo privado', commits: 4, isPrivate: true }],
    });

    const open = await getStats(new Request(SITE), {
      params: Promise.resolve({ username: 'asere' }),
    });
    expect(await open.json()).toMatchObject({
      includesPrivate: false,
      totalCommits: 0,
      pullRequests: 2,
    });
  });

  it('only gives a private render to its owner', async () => {
    mockGitHub();
    const owner = session();
    const post = (request: Request) =>
      postRender(new Request(request, { method: 'POST', body: '{"private":true}' }));
    expect((await post(new Request(`${SITE}/api/renders`))).status).toBe(401);

    const created = await post(signedIn(owner, `${SITE}/api/renders`));
    const { id } = await created.json();
    await vi.waitFor(() => expect(renderQueue().get(id)?.state).toBe('done'));
    const params = { params: Promise.resolve({ id }) };
    const stranger = signedIn(session(), SITE);

    for (const request of [new Request(SITE), stranger]) {
      expect((await getRender(request, params)).status).toBe(404);
      expect((await postFile(request, params)).status).toBe(404);
    }
    expect((await getRender(signedIn(owner, SITE), params)).status).toBe(200);
    expect(await (await postFile(signedIn(owner, SITE), params)).text()).toBe('mp4');
  });
});
