import { pickPersona } from './persona';
import type { RawActivity, RawRepository } from './raw-activity';
import type { ActivityTier, WrappedStats } from './schema';
import type { WrappedPeriod } from './year';

const DAY_MS = 86_400_000;
const MAX_LANGUAGES = 5;

export const isPublicRepository = (repo: RawRepository): boolean =>
  !repo.isPrivate && repo.visibility === 'PUBLIC';

export function computeStats(
  raw: RawActivity,
  period: WrappedPeriod,
  /** Only for a signed-in user's own recap. */
  { includePrivate = false } = {},
): WrappedStats {
  const repositories = new Map(
    raw.repositories
      .filter((repo) => includePrivate || isPublicRepository(repo))
      .map((repo) => [repo.id, repo]),
  );

  // Monthly windows can repeat a day at the boundary: one entry per repository and date.
  const perRepoDay = new Map<string, { repositoryId: string; date: string; commits: number }>();
  for (const entry of raw.commitDays) {
    const date = entry.occurredAt.slice(0, 10);
    if (!repositories.has(entry.repositoryId) || !date.startsWith(`${period.year}-`)) continue;
    const key = `${entry.repositoryId} ${date}`;
    const commits = Math.max(entry.commitCount, perRepoDay.get(key)?.commits ?? 0);
    perRepoDay.set(key, { repositoryId: entry.repositoryId, date, commits });
  }

  const byDate = new Map<string, number>();
  const byRepo = new Map<string, number>();
  const monthlyCommits = Array.from({ length: 12 }, () => 0);
  let totalCommits = 0;
  for (const { repositoryId, date, commits } of perRepoDay.values()) {
    if (commits === 0) continue;
    totalCommits += commits;
    byDate.set(date, (byDate.get(date) ?? 0) + commits);
    byRepo.set(repositoryId, (byRepo.get(repositoryId) ?? 0) + commits);
    const month = Number(date.slice(5, 7)) - 1;
    monthlyCommits[month] = (monthlyCommits[month] ?? 0) + commits;
  }

  const days = [...byDate]
    .map(([date, commits]) => ({ date, commits }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const busiestDay = days.reduce<WrappedStats['busiestDay']>(
    (best, day) => (!best || day.commits > best.commits ? day : best),
    null,
  );
  const topMonthCommits = Math.max(...monthlyCommits);

  let privateRank = 0;
  const topRepos = [...byRepo]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, commits]) => {
      const repo = repositories.get(id);
      const isPrivate = !!repo && !isPublicRepository(repo);
      // The recap is made to be shared, so a private name never reaches it.
      if (isPrivate) privateRank++;
      const hidden = privateRank > 1 ? `Repo privado ${privateRank}` : 'Repo privado';
      return { name: isPrivate ? hidden : (repo?.nameWithOwner ?? id), commits, isPrivate };
    });

  const weekdayCommits = Array.from({ length: 7 }, () => 0);
  for (const { date, commits } of days) {
    const weekday = weekdayOf(date);
    weekdayCommits[weekday] = (weekdayCommits[weekday] ?? 0) + commits;
  }
  const topWeekdayCommits = Math.max(...weekdayCommits);
  // A tie has no favourite: picking one of them would be making it up.
  const isTied = weekdayCommits.filter((commits) => commits === topWeekdayCommits).length > 1;

  const stats = {
    username: raw.login,
    includesPrivate: includePrivate,
    name: raw.name,
    year: period.year,
    periodEnd: period.to.slice(0, 10),
    isYearComplete: period.isComplete,
    totalCommits,
    reposCount: byRepo.size,
    topRepos,
    busiestDay,
    busiestMonth:
      topMonthCommits > 0
        ? { month: monthlyCommits.indexOf(topMonthCommits) + 1, commits: topMonthCommits }
        : null,
    monthlyCommits,
    weekdayCommits,
    favoriteWeekday: isTied ? null : weekdayCommits.indexOf(topWeekdayCommits),
    longestStreak: longestStreak(days.map((day) => day.date)),
    activeDays: days.length,
    fridays: fridayActivity(days),
    days,
    languages: estimateLanguages(byRepo, repositories),
    pullRequests: raw.pullRequests,
    issues: raw.issues,
    isPartial: raw.isPartial,
    tier: activityTier(totalCommits, (raw.pullRequests ?? 0) + (raw.issues ?? 0)),
  };
  return { ...stats, persona: pickPersona(stats) };
}

/** 0 = Monday, 6 = Sunday. */
const weekdayOf = (date: string): number => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

function fridayActivity(days: WrappedStats['days']): WrappedStats['fridays'] {
  const fridays = days.filter((day) => weekdayOf(day.date) === 4);
  return {
    commits: fridays.reduce((sum, day) => sum + day.commits, 0),
    busiest: fridays.reduce<WrappedStats['busiestDay']>(
      (best, day) => (!best || day.commits > best.commits ? day : best),
      null,
    ),
  };
}

/** Expects unique, sorted `YYYY-MM-DD` dates. */
export function longestStreak(dates: string[]): WrappedStats['longestStreak'] {
  let best: WrappedStats['longestStreak'] = null;
  let start = '';
  let length = 0;
  let previous = Number.NaN;
  for (const date of dates) {
    const time = Date.parse(`${date}T00:00:00Z`);
    if (time - previous === DAY_MS) {
      length++;
    } else {
      start = date;
      length = 1;
    }
    previous = time;
    if (!best || length > best.days) best = { days: length, start, end: date };
  }
  return best;
}

/**
 * Estimate: each repository splits its commits across its languages by bytes of code.
 * GitHub does not report which language each commit touched.
 */
function estimateLanguages(
  commitsByRepo: Map<string, number>,
  repositories: Map<string, RawRepository>,
): WrappedStats['languages'] {
  const totals = new Map<string, { color: string | null; weight: number }>();
  for (const [id, commits] of commitsByRepo) {
    const languages = repositories.get(id)?.languages ?? [];
    const bytes = languages.reduce((sum, language) => sum + language.size, 0);
    if (bytes === 0) continue;
    for (const { name, color, size } of languages) {
      const weight = (totals.get(name)?.weight ?? 0) + (commits * size) / bytes;
      totals.set(name, { color, weight });
    }
  }
  const total = [...totals.values()].reduce((sum, language) => sum + language.weight, 0);
  return [...totals]
    .map(([name, { color, weight }]) => ({ name, color, share: weight / total }))
    .sort((a, b) => b.share - a.share)
    .slice(0, MAX_LANGUAGES);
}

function activityTier(commits: number, collaborations: number): ActivityTier {
  if (commits === 0 && collaborations === 0) return 'none';
  if (commits < 100) return 'low';
  return commits < 600 ? 'medium' : 'high';
}
