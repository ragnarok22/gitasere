import { z } from 'zod';

const count = z.number().int().nonnegative();

export const wrappedStatsSchema = z.object({
  username: z.string(),
  name: z.string().nullable(),
  year: z.number().int(),
  periodEnd: z.string(),
  isYearComplete: z.boolean(),
  totalCommits: count,
  reposCount: count,
  topRepo: z.object({ name: z.string(), commits: count }).nullable(),
  busiestDay: z.object({ date: z.string(), commits: count }).nullable(),
  busiestMonth: z.object({ month: z.number().int().min(1).max(12), commits: count }).nullable(),
  monthlyCommits: z.array(count).length(12),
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
});

export type WrappedStats = z.infer<typeof wrappedStatsSchema>;
export type ActivityTier = WrappedStats['tier'];
