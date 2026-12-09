import { describe, expect, it } from 'vitest';
import { computeStats, longestStreak } from '../../src/stats/compute-stats';
import { wrappedStatsSchema } from '../../src/stats/schema';
import { wrappedPeriod } from '../../src/stats/year';
import { activity, commit, repository } from './fixtures';

const period = wrappedPeriod(new Date('2026-12-09T12:00:00Z'));

describe('computeStats', () => {
  it('adds up commits, days, months and the busiest repository', () => {
    const stats = computeStats(
      activity({
        repositories: [repository('one'), repository('two')],
        commitDays: [
          commit('one', '2026-03-01', 4),
          commit('two', '2026-03-01', 3),
          commit('one', '2026-03-02', 2),
          commit('two', '2026-07-10', 5),
        ],
      }),
      period,
    );
    expect(stats.totalCommits).toBe(14);
    expect(stats.reposCount).toBe(2);
    expect(stats.activeDays).toBe(3);
    expect(stats.busiestDay).toEqual({ date: '2026-03-01', commits: 7 });
    expect(stats.busiestMonth).toEqual({ month: 3, commits: 9 });
    expect(stats.topRepos).toEqual([
      { name: 'asere/two', commits: 8, isPrivate: false },
      { name: 'asere/one', commits: 6, isPrivate: false },
    ]);
    // 2026-03-01 is a Sunday, 2026-03-02 a Monday and 2026-07-10 a Friday.
    expect(stats.weekdayCommits).toEqual([2, 0, 0, 0, 5, 0, 7]);
    expect(stats.favoriteWeekday).toBe(6);
    expect(wrappedStatsSchema.parse(stats)).toEqual(stats);
  });

  it('drops private and internal repositories from every number', () => {
    const stats = computeStats(
      activity({
        repositories: [
          repository('open'),
          repository('secret', { isPrivate: true, visibility: 'PRIVATE' }),
          repository('internal', { visibility: 'INTERNAL' }),
        ],
        commitDays: [
          commit('open', '2026-05-01', 1),
          commit('secret', '2026-05-02', 50),
          commit('internal', '2026-05-03', 50),
        ],
      }),
      period,
    );
    expect(stats.totalCommits).toBe(1);
    expect(stats.activeDays).toBe(1);
    expect(stats.longestStreak?.days).toBe(1);
    expect(JSON.stringify(stats)).not.toMatch(/secret|internal/);
  });

  it('does not count a repeated day twice nor days from another year', () => {
    const stats = computeStats(
      activity({
        repositories: [repository('one')],
        commitDays: [
          commit('one', '2026-01-31', 3),
          commit('one', '2026-01-31', 3),
          commit('one', '2025-12-31', 9),
        ],
      }),
      period,
    );
    expect(stats.totalCommits).toBe(3);
  });

  it('counts Friday commits', () => {
    const stats = computeStats(
      activity({
        repositories: [repository('one')],
        // 2026-03-06 and 2026-03-13 are Fridays; 2026-03-07 is a Saturday.
        commitDays: [
          commit('one', '2026-03-06', 2),
          commit('one', '2026-03-07', 9),
          commit('one', '2026-03-13', 5),
        ],
      }),
      period,
    );
    expect(stats.fridays).toEqual({ commits: 7, busiest: { date: '2026-03-13', commits: 5 } });
  });

  it('has no favourite weekday when the top ones are tied', () => {
    const stats = computeStats(
      activity({
        repositories: [repository('one')],
        commitDays: [commit('one', '2026-03-02', 2), commit('one', '2026-03-03', 2)],
      }),
      period,
    );
    expect(stats.favoriteWeekday).toBeNull();
  });

  it('estimates languages by weighting bytes with commits', () => {
    const stats = computeStats(
      activity({
        repositories: [
          repository('ts'),
          repository('mixed', {
            languages: [
              { name: 'Python', color: null, size: 50 },
              { name: 'TypeScript', color: '#3178c6', size: 50 },
            ],
          }),
        ],
        commitDays: [commit('ts', '2026-02-01', 2), commit('mixed', '2026-02-02', 2)],
      }),
      period,
    );
    expect(stats.languages.map((language) => [language.name, language.share])).toEqual([
      ['TypeScript', 0.75],
      ['Python', 0.25],
    ]);
  });

  it('handles a user with no activity', () => {
    const stats = computeStats(activity(), period);
    expect(stats).toMatchObject({
      tier: 'none',
      totalCommits: 0,
      topRepos: [],
      favoriteWeekday: null,
      persona: 'resting',
      busiestDay: null,
      busiestMonth: null,
      longestStreak: null,
      languages: [],
      fridays: { commits: 0, busiest: null },
    });
  });

  it.each([
    [0, 1, 'low'],
    [99, 0, 'low'],
    [100, 0, 'medium'],
    [600, 0, 'high'],
  ])('with %i commits and %i PRs the tier is %s', (commits, pullRequests, tier) => {
    const stats = computeStats(
      activity({
        repositories: [repository('one')],
        commitDays: commits ? [commit('one', '2026-04-04', commits)] : [],
        pullRequests,
      }),
      period,
    );
    expect(stats.tier).toBe(tier);
  });
});

describe('longestStreak', () => {
  it('crosses months and keeps the longest streak', () => {
    expect(
      longestStreak(['2026-01-05', '2026-01-30', '2026-01-31', '2026-02-01', '2026-03-09']),
    ).toEqual({ days: 3, start: '2026-01-30', end: '2026-02-01' });
  });

  it('returns null without dates', () => {
    expect(longestStreak([])).toBeNull();
  });
});

describe('private repositories', () => {
  const raw = {
    login: 'asere',
    name: null,
    repositories: ['a', 'b'].map((id) => ({
      id,
      nameWithOwner: `asere/secret-${id}`,
      isPrivate: true,
      visibility: 'PRIVATE' as const,
      languages: [],
    })),
    commitDays: [
      { repositoryId: 'a', occurredAt: '2026-01-02', commitCount: 3 },
      { repositoryId: 'b', occurredAt: '2026-01-02', commitCount: 1 },
    ],
    pullRequests: 0,
    issues: 0,
    isPartial: false,
  };
  const period = wrappedPeriod(new Date('2026-02-10T00:00:00Z'));

  it('are only counted when asked, and never by name', () => {
    expect(computeStats(raw, period).totalCommits).toBe(0);
    const stats = computeStats(raw, period, { includePrivate: true });
    expect(stats.totalCommits).toBe(4);
    expect(stats.topRepos.map((repo) => repo.name)).toEqual(['Repo privado', 'Repo privado 2']);
    expect(JSON.stringify(stats)).not.toContain('secret');
  });
});
