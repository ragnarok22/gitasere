import { z } from 'zod';

const count = z.number().int().nonnegative();

export const wrappedStatsSchema = z.object({
  username: z.string(),
  includesPrivate: z.boolean(),
  name: z.string().nullable(),
  year: z.number().int(),
  periodEnd: z.string(),
  isYearComplete: z.boolean(),
  totalCommits: count,
  reposCount: count,
  topRepos: z.array(z.object({ name: z.string(), commits: count, isPrivate: z.boolean() })).max(3),
  busiestDay: z.object({ date: z.string(), commits: count }).nullable(),
  busiestMonth: z.object({ month: z.number().int().min(1).max(12), commits: count }).nullable(),
  monthlyCommits: z.array(count).length(12),
  /** Commits per weekday, Monday first. */
  weekdayCommits: z.array(count).length(7),
  favoriteWeekday: z.number().int().min(0).max(6).nullable(),
  longestStreak: z.object({ days: count, start: z.string(), end: z.string() }).nullable(),
  activeDays: count,
  /** Commits made on Fridays, and the Friday with the most commits. */
  fridays: z.object({
    commits: count,
    busiest: z.object({ date: z.string(), commits: count }).nullable(),
  }),
  days: z.array(z.object({ date: z.string(), commits: count })),
  languages: z.array(
    z.object({ name: z.string(), color: z.string().nullable(), share: z.number().min(0).max(1) }),
  ),
  pullRequests: count.nullable(),
  issues: count.nullable(),
  isPartial: z.boolean(),
  tier: z.enum(['none', 'low', 'medium', 'high']),
  persona: z.enum([
    'resting',
    'relaxed',
    'builder',
    'collaborator',
    'friday',
    'weekend',
    'polyglot',
    'consistent',
    'unstoppable',
    'marathon',
  ]),
});

export type WrappedStats = z.infer<typeof wrappedStatsSchema>;
export type ActivityTier = WrappedStats['tier'];
