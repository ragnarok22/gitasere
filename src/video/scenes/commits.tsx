import { plural } from '../../shared/format';
import { videoCopy } from '../copy';
import { Counter, Headline, Label, Poster, Rise, Sunburst } from '../primitives';
import { colors, fitSize } from '../theme';
import type { SceneProps } from './types';

export function Commits({ stats }: SceneProps) {
  const total = String(stats.totalCommits);
  return (
    <Poster
      background={colors.paper}
      accent={colors.teal}
      decoration={<Sunburst color={colors.mango} x={1000} y={260} size={760} />}
    >
      <Rise>
        <Headline size={92}>{videoCopy(stats).commits}</Headline>
      </Rise>
      <Rise delay={8}>
        <Label size={76}>Te mandaste</Label>
        <Counter
          value={stats.totalCommits}
          size={fitSize(total, 560, 0.56)}
          color={colors.tomato}
          shadow={colors.ink}
        />
        <Label size={110} style={{ fontWeight: 900 }}>
          {stats.totalCommits === 1 ? 'commit público' : 'commits públicos'}
        </Label>
      </Rise>
      <Rise delay={50} style={{ backgroundColor: colors.teal, padding: '28px 36px' }}>
        <Label color={colors.paper}>
          {stats.reposCount > 0
            ? `En ${plural(stats.reposCount, 'repositorio', 'repositorios')} · ${plural(stats.activeDays, 'día', 'días')} con candela`
            : 'Este año no hubo commits públicos. Tranquilo, el repo no se mueve de ahí.'}
        </Label>
      </Rise>
    </Poster>
  );
}
