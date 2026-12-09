import { formatDay, MONTHS, plural } from '../../shared/format';
import { videoCopy } from '../copy';
import { Headline, Label, Poster, Rise, useEnter } from '../primitives';
import { colors, fonts } from '../theme';
import type { SceneProps } from './types';

const CHART_HEIGHT = 520;

export function Month({ stats }: SceneProps) {
  const grow = useEnter(10);
  const peak = Math.max(...stats.monthlyCommits, 1);
  return (
    <Poster background={colors.teal} accent={colors.pink}>
      <Rise>
        <Label color={colors.mango}>Aquí fue donde más diste candela</Label>
        <Headline size={94} color={colors.paper} shadow={colors.ink}>
          {videoCopy(stats).month}
        </Headline>
      </Rise>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: CHART_HEIGHT + 60 }}>
        {stats.monthlyCommits.map((commits, index) => (
          <div
            key={MONTHS[index]}
            style={{ width: 64, display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          >
            <div
              style={{
                width: 64,
                height: Math.max(8, (commits / peak) * CHART_HEIGHT * grow),
                backgroundColor: commits === peak ? colors.mango : colors.paper,
              }}
            />
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: 28,
                color: colors.paper,
                height: 60,
                lineHeight: '60px',
              }}
            >
              {MONTHS[index]?.slice(0, 1).toUpperCase()}
            </div>
          </div>
        ))}
      </div>
      {stats.busiestDay && (
        <Rise delay={36} style={{ backgroundColor: colors.paper, padding: '28px 36px' }}>
          <Label>
            Tu día grande: {formatDay(stats.busiestDay.date)}, con{' '}
            {plural(stats.busiestDay.commits, 'commit', 'commits')}
          </Label>
        </Rise>
      )}
    </Poster>
  );
}
