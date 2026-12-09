import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchActivity } from '../../src/server/github/fetch-activity';
import { wrappedPeriod } from '../../src/stats/year';

const period = wrappedPeriod(new Date('2026-02-10T00:00:00Z'));

const owner = (type = 'User') => ({
  repositoryOwner: { __typename: type, login: 'Asere', name: 'A', avatarUrl: 'https://x.test/a' },
});

const repo = (id: string, isPrivate: boolean) => ({
  repository: {
    id,
    nameWithOwner: `Asere/${id}`,
    isPrivate,
    visibility: isPrivate ? 'PRIVATE' : 'PUBLIC',
  },
  contributions: {
    pageInfo: { hasNextPage: false },
    nodes: [{ occurredAt: '2026-01-02T08:00:00Z', commitCount: 3 }],
  },
});

function mockGitHub(responses: Record<string, unknown>, onCommit?: () => Promise<void>) {
  const calls: { query: string; variables: Record<string, unknown> }[] = [];
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    const body = JSON.parse(init.body as string) as (typeof calls)[number];
    calls.push(body);
    const name = /query (\w+)/.exec(body.query)?.[1] ?? '';
    if (name === 'Commits') await onCommit?.();
    const response = responses[name];
    return response instanceof Response ? response : Response.json({ data: response });
  });
  return calls;
}

describe('fetchActivity', () => {
  beforeEach(() => vi.stubEnv('GITHUB_TOKEN', 'test-token'));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const base = {
    Owner: owner(),
    Commits: {
      user: {
        contributionsCollection: {
          commitContributionsByRepository: [repo('open', false), repo('secret', true)],
        },
      },
    },
    Languages: { nodes: [{ id: 'open', languages: { edges: [] } }] },
    Collaborations: { pullRequests: { issueCount: 4 }, issues: { issueCount: 1 } },
  };

  it('asks for one window per month and never queries private repositories', async () => {
    const calls = mockGitHub(base);
    const raw = await fetchActivity('asere', period);
    expect(calls.filter((call) => call.query.includes('query Commits'))).toHaveLength(2);
    expect(raw.repositories.map((r) => r.id)).toEqual(['open']);
    expect(calls.find((call) => call.query.includes('query Languages'))?.variables.ids).toEqual([
      'open',
    ]);
    expect(raw).toMatchObject({ login: 'Asere', pullRequests: 4, issues: 1, isPartial: false });
  });

  it('marks capped days as partial and keeps split windows within the request limit', async () => {
    let active = 0;
    let peak = 0;
    mockGitHub(
      {
        ...base,
        Commits: {
          user: {
            contributionsCollection: {
              commitContributionsByRepository: Array.from({ length: 100 }, (_, i) =>
                repo(`r${i}`, false),
              ),
            },
          },
        },
      },
      async () => {
        peak = Math.max(peak, ++active);
        await new Promise<void>((resolve) => setImmediate(resolve));
        active--;
      },
    );
    expect((await fetchActivity('asere', period)).isPartial).toBe(true);
    expect(peak).toBe(3);
  });

  it('splits a window that hits the cap so no repository is lost', async () => {
    // One repository per day of January: any window longer than 100 repos is truncated.
    const all = Array.from({ length: 150 }, (_, i) => ({
      ...repo(`r${i}`, false),
      day: 1 + Math.floor(i / 5),
    }));
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      const { query, variables } = JSON.parse(init.body as string);
      if (query.includes('query Owner')) return Response.json({ data: base.Owner });
      if (query.includes('query Languages')) return Response.json({ data: { nodes: [] } });
      if (query.includes('query Collaborations')) {
        return Response.json({ data: base.Collaborations });
      }
      const from = new Date(variables.from);
      const to = new Date(variables.to);
      const groups = all
        .filter(({ day }) => {
          const date = Date.UTC(2026, 0, day, 8);
          return date >= from.getTime() && date <= to.getTime();
        })
        .slice(0, 100)
        .map(({ day: _day, ...group }) => group);
      return Response.json({
        data: { user: { contributionsCollection: { commitContributionsByRepository: groups } } },
      });
    });
    const raw = await fetchActivity('asere', period);
    expect(raw.repositories).toHaveLength(150);
    expect(raw.isPartial).toBe(false);
  });

  it('carries on without PRs and issues when the search fails', async () => {
    mockGitHub({ ...base, Collaborations: new Response(null, { status: 429 }) });
    expect(await fetchActivity('asere', period)).toMatchObject({
      pullRequests: null,
      issues: null,
    });
  });

  it.each([
    [{ repositoryOwner: null }, 'user_not_found'],
    [owner('Organization'), 'not_a_user'],
    [new Response(null, { status: 403 }), 'rate_limited'],
    [new Response(null, { status: 401 }), 'misconfigured'],
    [new Response(null, { status: 500 }), 'upstream'],
  ])('maps failures to error codes', async (response, code) => {
    mockGitHub({ ...base, Owner: response });
    await expect(fetchActivity('asere', period)).rejects.toMatchObject({ code });
  });

  it('requires a token', async () => {
    vi.stubEnv('GITHUB_TOKEN', '');
    await expect(fetchActivity('asere', period)).rejects.toMatchObject({ code: 'misconfigured' });
  });
});
