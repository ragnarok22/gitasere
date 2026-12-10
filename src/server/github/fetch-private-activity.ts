import 'server-only';
import { z } from 'zod';
import { AppError } from '../../shared/errors';
import type { RawActivity, RawCommitDay, RawRepository } from '../../stats/raw-activity';
import type { WrappedPeriod } from '../../stats/year';
import type { Session } from '../auth/session';
import { requireGithubApp } from '../env';
import { githubQuery } from './client';
import { collaborationsSchema, mapLimit } from './fetch-activity';
import { COLLABORATIONS_QUERY, PRIVATE_HISTORY_QUERY, PRIVATE_REPOSITORIES_QUERY } from './queries';

const CONCURRENCY = 3;
const REPOSITORY_BATCH = 10;
const PAGE_SIZE = 100;
const MAX_REPOSITORY_PAGES = 10;
/** 100 commits each, so up to 3,000 commits per repository. */
const MAX_HISTORY_PAGES = 30;

const installationsSchema = z.object({ installations: z.array(z.object({ id: z.number() })) });
const repositoriesSchema = z.object({
  repositories: z.array(
    z.object({
      node_id: z.string(),
      private: z.boolean(),
      fork: z.boolean(),
      pushed_at: z.string().nullable(),
    }),
  ),
});

const historySchema = z.object({
  pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() }),
  nodes: z.array(z.object({ authoredDate: z.string() })),
});
const branchSchema = z
  .object({ target: z.object({ history: historySchema.optional() }) })
  .nullable();
const privateSchema = z.object({
  nodes: z.array(
    z
      .object({
        id: z.string(),
        isPrivate: z.boolean(),
        visibility: z.enum(['PUBLIC', 'PRIVATE', 'INTERNAL']),
        languages: z.object({
          edges: z.array(
            z.object({
              size: z.number(),
              node: z.object({ name: z.string(), color: z.string().nullable() }),
            }),
          ),
        }),
        defaultBranchRef: branchSchema,
      })
      .nullable(),
  ),
});
const pageSchema = z.object({ node: z.object({ defaultBranchRef: branchSchema }).nullable() });

async function githubRest<T>(schema: z.ZodType<T>, path: string, token: string): Promise<T> {
  const response = await fetch(`${requireGithubApp().GITHUB_REST_URL}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'gitasere',
    },
    signal: AbortSignal.timeout(20_000),
    cache: 'no-store',
  }).catch(() => null);
  if (!response) throw new AppError('upstream', 'no response');
  if (response.status === 401) throw new AppError('session_expired');
  if (response.status === 403 || response.status === 429) throw new AppError('rate_limited');
  const parsed = schema.safeParse(await response.json().catch(() => null));
  if (!response.ok || !parsed.success) throw new AppError('upstream', `HTTP ${response.status}`);
  return parsed.data;
}

/** The app installations the user can reach; none means no repository was shared yet. */
export async function listInstallations(token: string) {
  const { installations } = await githubRest(
    installationsSchema,
    `/user/installations?per_page=${PAGE_SIZE}`,
    token,
  );
  return installations;
}

/** The private repositories the user chose to share that were touched during the year. */
async function listRepositories(token: string, year: number) {
  const installations = await listInstallations(token);
  if (installations.length === 0) throw new AppError('not_installed');

  const ids = new Set<string>();
  let truncated = false;
  for (const { id } of installations) {
    for (let page = 1; ; page++) {
      const { repositories } = await githubRest(
        repositoriesSchema,
        `/user/installations/${id}/repositories?per_page=${PAGE_SIZE}&page=${page}`,
        token,
      );
      for (const repository of repositories) {
        // Public ones are already counted, and commits in forks never count.
        if (!repository.private || repository.fork) continue;
        if (repository.pushed_at && repository.pushed_at >= `${year}-01-01`) {
          ids.add(repository.node_id);
        }
      }
      if (repositories.length < PAGE_SIZE) break;
      if (page === MAX_REPOSITORY_PAGES) {
        truncated = true;
        break;
      }
    }
  }
  return { ids: [...ids], truncated };
}

export async function fetchPrivateActivity(
  session: Session,
  period: WrappedPeriod,
): Promise<RawActivity> {
  const { token, login, userId } = session;
  const listed = await listRepositories(token, period.year);
  let isPartial = listed.truncated;
  const window = { author: userId, since: period.from, until: period.to };
  // A repository can vanish or be blocked (SAML, organization rules) after it was listed.
  const skip = () => {
    isPartial = true;
  };

  const batches = Array.from(
    { length: Math.ceil(listed.ids.length / REPOSITORY_BATCH) },
    (_, index) => listed.ids.slice(index * REPOSITORY_BATCH, (index + 1) * REPOSITORY_BATCH),
  );
  const results = await mapLimit(batches, CONCURRENCY, (ids) =>
    githubQuery(privateSchema, PRIVATE_REPOSITORIES_QUERY, { ids, ...window }, token, skip),
  );
  const nodes = results
    .flatMap((result) => result.nodes)
    .filter((node) => node !== null)
    .filter((node) => node.isPrivate);

  const repositories: RawRepository[] = [];
  const commitDays: RawCommitDay[] = [];
  await mapLimit(nodes, CONCURRENCY, async (node) => {
    // `computeStats` keeps one entry per repository and day, so commits are added up here.
    const perDay = new Map<string, number>();
    let history = node.defaultBranchRef?.target.history;
    for (let page = 1; history; page++) {
      for (const { authoredDate } of history.nodes) {
        const date = authoredDate.slice(0, 10);
        perDay.set(date, (perDay.get(date) ?? 0) + 1);
      }
      const { hasNextPage, endCursor } = history.pageInfo;
      if (!hasNextPage || !endCursor) break;
      if (page === MAX_HISTORY_PAGES) {
        isPartial = true;
        break;
      }
      const next = await githubQuery(
        pageSchema,
        PRIVATE_HISTORY_QUERY,
        { id: node.id, cursor: endCursor, ...window },
        token,
        skip,
      );
      history = next.node?.defaultBranchRef?.target.history;
    }
    if (perDay.size === 0) return;
    repositories.push({
      id: node.id,
      nameWithOwner: '',
      isPrivate: true,
      visibility: node.visibility,
      languages: node.languages.edges.map(({ size, node: language }) => ({ ...language, size })),
    });
    for (const [date, commitCount] of perDay) {
      commitDays.push({ repositoryId: node.id, occurredAt: `${date}T00:00:00Z`, commitCount });
    }
  });

  const range = `created:${period.year}-01-01..${period.to.slice(0, 10)}`;
  const base = `author:${login} -is:public ${range}`;
  const collaborations = await githubQuery(
    collaborationsSchema,
    COLLABORATIONS_QUERY,
    { pullRequests: `${base} is:pr`, issues: `${base} is:issue` },
    token,
  ).catch((error: unknown) => {
    if (error instanceof AppError && error.code !== 'session_expired') return null;
    throw error;
  });

  return {
    login,
    name: null,
    repositories,
    commitDays,
    pullRequests: collaborations?.pullRequests.issueCount ?? null,
    issues: collaborations?.issues.issueCount ?? null,
    isPartial,
  };
}
