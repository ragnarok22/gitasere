import { formatNumber, plural } from '../../shared/format';
import { videoCopy } from '../copy';
import { Counter, Headline, Label, Poster, Rise, Sunburst } from '../primitives';
import { colors, fitSize } from '../theme';
import type { SceneProps } from './types';

export function Commits({ stats }: SceneProps) {
  const copy = videoCopy(stats);
  const scope = stats.includesPrivate ? '' : ' públicos';
  const total = formatNumber(stats.totalCommits);
  return (
    <Poster
      background={colors.paper}
      accent={colors.teal}
      transition="sweep"
      decoration={<Sunburst color={colors.mango} x={1000} y={260} size={760} />}
    >
      <Rise>
        <Headline size={92}>{copy.commits}</Headline>
      </Rise>
      <Rise delay={5}>
        <Label size={76}>Te mandaste</Label>
        <Counter
          value={stats.totalCommits}
          size={fitSize(total, 600, 0.5)}
          color={colors.tomato}
          shadow={colors.ink}
        />
        <Label size={110} style={{ fontWeight: 900 }}>
          {stats.totalCommits === 1
            ? `commit${stats.includesPrivate ? '' : ' público'}`
            : `commits${scope}`}
        </Label>
      </Rise>
      <Rise delay={30} style={{ backgroundColor: colors.teal, padding: '28px 36px' }}>
        <Label color={colors.paper}>
          {stats.reposCount > 0
            ? `En ${plural(stats.reposCount, 'repositorio', 'repositorios')} y ${plural(stats.activeDays, 'día', 'días')} con candela`
            : `Este año no hubo commits${scope}. Tranquilo, el repo no se mueve de ahí.`}
        </Label>
      </Rise>
      {copy.collaborations.length > 0 && (
        <div style={{ display: 'flex', gap: 24 }}>
          {copy.collaborations.map(({ kind, value, label }, index) => (
            <Rise
              key={kind}
              delay={42 + index * 6}
              style={{
                flex: 1,
                backgroundColor: kind === 'pullRequests' ? colors.ink : colors.tomato,
                padding: '22px 30px',
              }}
            >
              <Label color={colors.mango} size={96} style={{ fontWeight: 900 }}>
                {formatNumber(value)}
              </Label>
              <Label color={colors.paper} size={44}>
                {label}
              </Label>
            </Rise>
          ))}
        </div>
      )}
    </Poster>
  );
}
