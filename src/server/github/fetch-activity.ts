import 'server-only';
import { z } from 'zod';
import { AppError } from '../../shared/errors';
import type { RawActivity, RawCommitDay, RawRepository } from '../../stats/raw-activity';
import { monthWindows, type WrappedPeriod } from '../../stats/year';
import { githubQuery } from './client';
import { COLLABORATIONS_QUERY, COMMITS_QUERY, LANGUAGES_QUERY, OWNER_QUERY } from './queries';

const CONCURRENCY = 3;
const LANGUAGE_BATCH = 50;
/** Most repositories GitHub returns per window. */
const MAX_REPOSITORIES = 100;
const DAY_MS = 86_400_000;

const ownerSchema = z.object({
  repositoryOwner: z
    .object({
      __typename: z.string(),
      login: z.string(),
      avatarUrl: z.url(),
      name: z.string().nullish(),
    })
    .nullable(),
});

const commitsSchema = z.object({
  user: z.object({
    contributionsCollection: z.object({
      commitContributionsByRepository: z.array(
        z.object({
          repository: z.object({
            id: z.string(),
            nameWithOwner: z.string(),
            isPrivate: z.boolean(),
            visibility: z.enum(['PUBLIC', 'PRIVATE', 'INTERNAL']),
          }),
          contributions: z.object({
            pageInfo: z.object({ hasNextPage: z.boolean() }),
            nodes: z.array(z.object({ occurredAt: z.string(), commitCount: z.number().int() })),
          }),
        }),
      ),
    }),
  }),
});

const languagesSchema = z.object({
  nodes: z.array(
    z
      .object({
        id: z.string(),
        languages: z.object({
          edges: z.array(
            z.object({
              size: z.number(),
              node: z.object({ name: z.string(), color: z.string().nullable() }),
            }),
          ),
        }),
      })
      .nullable(),
  ),
});

const searchSchema = z.object({ issueCount: z.number().int() });
export const collaborationsSchema = z.object({ pullRequests: searchSchema, issues: searchSchema });

export async function fetchOwner(username: string) {
  const { repositoryOwner } = await githubQuery(ownerSchema, OWNER_QUERY, { login: username });
  if (!repositoryOwner) throw new AppError('user_not_found');
  if (repositoryOwner.__typename !== 'User') throw new AppError('not_a_user');
  return repositoryOwner;
}

export async function mapLimit<T, R>(items: T[], limit: number, run: (item: T) => Promise<R>) {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += limit) {
    results.push(...(await Promise.all(items.slice(start, start + limit).map(run))));
  }
  return results;
}

/** All months and their split windows share the same request limit for this recap. */
function createCommitQuery(login: string) {
  const waiting: (() => void)[] = [];
  let active = 0;
  let failure: { error: unknown } | undefined;

  return async (from: string, to: string) => {
    if (active === CONCURRENCY) {
      await new Promise<void>((resolve) => waiting.push(resolve));
    } else {
      active++;
    }

    try {
      if (failure) throw failure.error;
      return await githubQuery(commitsSchema, COMMITS_QUERY, { login, from, to });
    } catch (error) {
      // Once the recap cannot complete, queued windows should not start new requests.
      failure ??= { error };
      throw error;
    } finally {
      const next = waiting.shift();
      if (next) next();
      else active--;
    }
  };
}

type CommitGroup = z.infer<
  typeof commitsSchema
>['user']['contributionsCollection']['commitContributionsByRepository'][number];

/**
 * GitHub returns at most 100 repositories and offers no cursor for the rest, so a window that hits
 * the cap is split in two at midnight until it fits or only a single day is left.
 */
async function fetchCommitGroups(
  query: ReturnType<typeof createCommitQuery>,
  from: string,
  to: string,
): Promise<{ groups: CommitGroup[]; truncated: boolean }> {
  const { user } = await query(from, to);
  const groups = user.contributionsCollection.commitContributionsByRepository;
  if (groups.length < MAX_REPOSITORIES) return { groups, truncated: false };

  const start = Date.parse(from);
  const middle = Math.floor((start + Date.parse(to)) / 2 / DAY_MS) * DAY_MS;
  if (middle <= start) return { groups, truncated: true };

  const [first, second] = await Promise.all([
    fetchCommitGroups(query, from, new Date(middle - 1000).toISOString()),
    fetchCommitGroups(query, new Date(middle).toISOString(), to),
  ]);
  return {
    groups: [...first.groups, ...second.groups],
    truncated: first.truncated || second.truncated,
  };
}

export async function fetchActivity(username: string, period: WrappedPeriod): Promise<RawActivity> {
  const owner = await fetchOwner(username);
  const login = owner.login;

  const queryCommits = createCommitQuery(login);
  const months = await mapLimit(monthWindows(period), CONCURRENCY, ({ from, to }) =>
    fetchCommitGroups(queryCommits, from, to),
  );

  const repositories = new Map<string, RawRepository>();
  const commitDays: RawCommitDay[] = [];
  let isPartial = false;
  for (const { groups, truncated } of months) {
    if (truncated) isPartial = true;
    for (const { repository, contributions } of groups) {
      // Private and internal repositories are dropped here, before asking anything else about them.
      if (repository.isPrivate || repository.visibility !== 'PUBLIC') continue;
      if (contributions.pageInfo.hasNextPage) isPartial = true;
      repositories.set(repository.id, { ...repository, languages: [] });
      for (const node of contributions.nodes) {
        commitDays.push({ repositoryId: repository.id, ...node });
      }
    }
  }

  const ids = [...repositories.keys()];
  const batches = Array.from({ length: Math.ceil(ids.length / LANGUAGE_BATCH) }, (_, index) =>
    ids.slice(index * LANGUAGE_BATCH, (index + 1) * LANGUAGE_BATCH),
  );
  const languageResults = await mapLimit(batches, CONCURRENCY, (batch) =>
    githubQuery(languagesSchema, LANGUAGES_QUERY, { ids: batch }),
  );
  for (const node of languageResults.flatMap((result) => result.nodes)) {
    const repository = node && repositories.get(node.id);
    if (!repository) continue;
    repository.languages = node.languages.edges.map(({ size, node: language }) => ({
      ...language,
      size,
    }));
  }

  const range = `created:${period.year}-01-01..${period.to.slice(0, 10)}`;
  const base = `author:${login} is:public ${range}`;
  // PRs and issues are a bonus: if the search fails, the recap goes on without them.
  const collaborations = await githubQuery(collaborationsSchema, COLLABORATIONS_QUERY, {
    pullRequests: `${base} is:pr`,
    issues: `${base} is:issue`,
  }).catch((error: unknown) => {
    if (error instanceof AppError && error.code !== 'misconfigured') return null;
    throw error;
  });

  return {
    login,
    name: owner.name?.trim() || null,
    repositories: [...repositories.values()],
    commitDays,
    pullRequests: collaborations?.pullRequests.issueCount ?? null,
    issues: collaborations?.issues.issueCount ?? null,
    isPartial,
  };
}
