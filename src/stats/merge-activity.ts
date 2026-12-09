import type { RawActivity } from './raw-activity';

/** Private counts are added on top of the public ones, which keep deciding if there is a figure. */
const add = (base: number | null, extra: number | null) =>
  base === null ? null : base + (extra ?? 0);

export function mergeActivity(open: RawActivity, hidden: RawActivity): RawActivity {
  return {
    login: open.login,
    name: open.name,
    repositories: [...open.repositories, ...hidden.repositories],
    commitDays: [...open.commitDays, ...hidden.commitDays],
    pullRequests: add(open.pullRequests, hidden.pullRequests),
    issues: add(open.issues, hidden.issues),
    isPartial: open.isPartial || hidden.isPartial,
  };
}
