import { formatNumber, WEEKDAYS, weekdayName } from '../../shared/format';
import { videoCopy } from '../copy';
import { Headline, Label, Poster, Rise, useEnter } from '../primitives';
import { colors, fonts } from '../theme';
import type { SceneProps } from './types';

const CHART_HEIGHT = 640;

export function Weekday({ stats }: SceneProps) {
  const grow = useEnter(10);
  const { favoriteWeekday, weekdayCommits } = stats;
  const peak = Math.max(...weekdayCommits, 1);
  return (
    <Poster background={colors.teal} accent={colors.pink} transition="split" justify="flex-end">
      <Rise>
        <Label color={colors.mango}>Tu día favorito</Label>
        <Headline size={108} color={colors.paper} shadow={colors.ink}>
          {videoCopy(stats).weekday}
        </Headline>
      </Rise>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24 }}>
        {weekdayCommits.map((commits, index) => (
          <div
            key={WEEKDAYS[index]}
            style={{ width: 108, display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          >
            <div
              style={{
                width: 108,
                height: Math.max(10, (commits / peak) * CHART_HEIGHT * grow),
                backgroundColor: index === favoriteWeekday ? colors.mango : colors.paper,
              }}
            />
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: 36,
                lineHeight: '80px',
                color: index === favoriteWeekday ? colors.mango : colors.paper,
              }}
            >
              {WEEKDAYS[index]?.slice(0, 3)}
            </div>
          </div>
        ))}
      </div>
      {favoriteWeekday !== null && (
        <Rise delay={24} style={{ backgroundColor: colors.ink, padding: '28px 36px' }}>
          <Label color={colors.paper}>
            {formatNumber(weekdayCommits[favoriteWeekday] ?? 0)} commits cayeron en{' '}
            {weekdayName(favoriteWeekday)}
          </Label>
        </Rise>
      )}
    </Poster>
  );
}
