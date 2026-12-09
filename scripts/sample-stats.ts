import { computeStats } from '../src/stats/compute-stats';
import { wrappedPeriod } from '../src/stats/year';

/** Made-up data, only to review the design. The app never uses it. */
export function sampleStats(kind: 'high' | 'low' | 'none') {
  const days = kind === 'high' ? 300 : kind === 'low' ? 4 : 0;
  const names = ['a-fairly-long-repository-name', 'api', 'dotfiles'];
  const commitDays = Array.from({ length: days }, (_, index) => ({
    repositoryId: String(index % 7 === 0 ? 1 : 0),
    occurredAt: new Date(Date.UTC(2026, 0, 1 + index)).toISOString(),
    commitCount: kind === 'high' ? 1 + ((index * 7) % 13) : 2,
  })).filter((_, index) => index % 23 !== 22);
  return computeStats(
    {
      login: kind === 'high' ? 'a-really-long-username-to-try-out' : 'asere',
      name: 'Sample Person',
      repositories: names.map((name, id) => ({
        id: String(id),
        nameWithOwner: `asere/${name}`,
        isPrivate: false,
        visibility: 'PUBLIC' as const,
        languages: [
          { name: 'TypeScript', color: null, size: 70 - id * 30 },
          { name: 'Python', color: null, size: 20 },
          { name: 'JavaScript', color: null, size: 10 },
        ],
      })),
      commitDays,
      pullRequests: kind === 'high' ? 128 : 0,
      issues: kind === 'high' ? 34 : 0,
      isPartial: false,
    },
    wrappedPeriod(new Date('2026-12-09T00:00:00Z')),
  );
}
