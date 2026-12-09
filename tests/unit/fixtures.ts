import type { RawActivity, RawRepository } from '../../src/stats/raw-activity';

export const repository = (id: string, overrides: Partial<RawRepository> = {}): RawRepository => ({
  id,
  nameWithOwner: `asere/${id}`,
  isPrivate: false,
  visibility: 'PUBLIC',
  languages: [{ name: 'TypeScript', color: '#3178c6', size: 100 }],
  ...overrides,
});

export const activity = (overrides: Partial<RawActivity> = {}): RawActivity => ({
  login: 'asere',
  name: 'El Asere',
  repositories: [],
  commitDays: [],
  pullRequests: 0,
  issues: 0,
  isPartial: false,
  ...overrides,
});

export const commit = (repositoryId: string, date: string, commitCount = 1) => ({
  repositoryId,
  occurredAt: `${date}T08:00:00Z`,
  commitCount,
});
