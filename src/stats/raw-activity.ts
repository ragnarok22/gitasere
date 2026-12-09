export type RawRepository = {
  id: string;
  nameWithOwner: string;
  isPrivate: boolean;
  visibility: 'PUBLIC' | 'PRIVATE' | 'INTERNAL';
  languages: { name: string; color: string | null; size: number }[];
};

export type RawCommitDay = {
  repositoryId: string;
  /** ISO date exactly as GitHub returns it (`occurredAt`). */
  occurredAt: string;
  commitCount: number;
};

export type RawActivity = {
  login: string;
  name: string | null;
  repositories: RawRepository[];
  commitDays: RawCommitDay[];
  pullRequests: number | null;
  issues: number | null;
  isPartial: boolean;
};
