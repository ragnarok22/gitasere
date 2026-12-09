import { readFile, writeFile } from 'node:fs/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as postFile } from '../../src/app/api/renders/[id]/file/route';
import { GET as getStatus } from '../../src/app/api/renders/[id]/route';
import { POST as postRender } from '../../src/app/api/renders/route';
import { GET as getStats } from '../../src/app/api/stats/[username]/route';
import { getAvatar } from '../../src/server/get-wrapped';
import { renderQueue } from '../../src/server/render-service';

vi.mock('../../src/server/render-video', () => ({
  renderVideo: vi.fn(async (_props: unknown, output: string) => writeFile(output, 'mp4')),
}));

let avatarUrl = 'https://avatars.githubusercontent.com/u/1';

function mockGitHub() {
  vi.stubGlobal('fetch', async (url: URL | string, init?: RequestInit) => {
    if (!init?.body) {
      return new Response('image', { headers: { 'content-type': 'image/png' } });
    }
    const { query, variables } = JSON.parse(init.body as string);
    if (query.includes('query Owner')) {
      const login = variables.login;
      return Response.json({
        data: {
          repositoryOwner:
            login === 'ghost' ? null : { __typename: 'User', login, name: null, avatarUrl },
        },
      });
    }
    if (query.includes('query Commits')) {
      return Response.json({
        data: {
          user: {
            contributionsCollection: {
              commitContributionsByRepository: [],
            },
          },
        },
      });
    }
    expect(String(url)).toContain('api.github.com');
    return Response.json({
      data: { pullRequests: { issueCount: 0 }, issues: { issueCount: 0 } },
    });
  });
}

const params = <T>(value: T) => ({ params: Promise.resolve(value) });
const request = (body?: unknown) =>
  new Request('http://gitasere.test', body ? { method: 'POST', body: JSON.stringify(body) } : {});

describe('API', () => {
  beforeEach(() => {
    vi.stubEnv('GITHUB_TOKEN', 'test-token');
    avatarUrl = 'https://avatars.githubusercontent.com/u/1';
    mockGitHub();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('returns the stats', async () => {
    const response = await getStats(request(), params({ username: 'Asere' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ username: 'asere', tier: 'none' });
  });

  it.each([
    ['not_valid', 400, 'invalid_username'],
    ['ghost', 404, 'user_not_found'],
  ])('responds with an error for %s', async (username, status, code) => {
    const response = await getStats(request(), params({ username }));
    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ error: { code } });
  });

  it('does not follow avatars outside GitHub', async () => {
    avatarUrl = 'https://attacker.test/photo.png';
    await expect(getAvatar('other')).rejects.toMatchObject({ code: 'upstream' });
  });

  it('only allows the mock avatar host while its URL is valid', async () => {
    vi.stubEnv('GITHUB_API_URL', 'http://localhost:4010/graphql');
    avatarUrl = 'http://localhost:4010/photo.png';
    await expect(getAvatar('mock-user')).resolves.toMatchObject({ type: 'image/png' });

    vi.stubEnv('GITHUB_API_URL', 'not a URL');
    await expect(getAvatar('mock-user')).rejects.toMatchObject({ code: 'upstream' });
  });

  it('renders, serves the file once and rate limits requests', async () => {
    const created = await postRender(request({ username: 'asere' }));
    expect(created.status).toBe(202);
    const { id } = await created.json();
    await vi.waitFor(() => expect(renderQueue().get(id)?.state).toBe('done'));

    const status = await getStatus(request(), params({ id }));
    expect(await status.json()).toEqual({ state: 'done', progress: 1 });

    const filePath = renderQueue().get(id)?.filePath ?? '';
    const fileRequest = () =>
      new Request(`http://gitasere.test/api/renders/${id}/file`, { method: 'POST' });
    const file = await postFile(fileRequest(), params({ id }));
    expect(file.headers.get('content-disposition')).toMatch(/gitasere-asere-\d{4}\.mp4/);
    expect(await file.text()).toBe('mp4');
    await expect(readFile(filePath)).rejects.toThrow();
    expect((await postFile(fileRequest(), params({ id }))).status).toBe(404);
    expect((await getStatus(request(), params({ id }))).status).toBe(404);

    expect((await postRender(request({}))).status).toBe(400);
    // Shared quota without a trusted proxy: 30 every 10 minutes.
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 31; attempt++) {
      statuses.push((await postRender(request({ username: 'ghost' }))).status);
    }
    expect(statuses.at(-1)).toBe(429);
  });
});
