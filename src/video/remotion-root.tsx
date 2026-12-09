import { Composition, registerRoot } from 'remotion';
import { computeStats } from '../stats/compute-stats';
import { wrappedPeriod } from '../stats/year';
import { composition, compositionMetadata } from './composition';

const emptyStats = computeStats(
  {
    login: 'asere',
    name: null,
    repositories: [],
    commitDays: [],
    pullRequests: 0,
    issues: 0,
    isPartial: false,
  },
  wrappedPeriod(new Date()),
);

function Root() {
  return (
    <Composition
      {...composition}
      durationInFrames={1}
      defaultProps={{ stats: emptyStats, avatarUrl: '' }}
      calculateMetadata={compositionMetadata}
    />
  );
}

registerRoot(Root);
