import { interpolate, useCurrentFrame } from 'remotion';
import { MONTHS, plural } from '../../shared/format';
import { Headline, Label, Poster, Rise } from '../primitives';
import { colors, fonts } from '../theme';
import type { SceneProps } from './types';

const CELL = 22;
const GAP = 4;
const LABEL_WIDTH = 94;

/** Portrait calendar: one row per month, one cell per day. */
export function Calendar({ stats }: SceneProps) {
  const frame = useCurrentFrame();
  const byDate = new Map(stats.days.map((day) => [day.date, day.commits]));
  const peak = stats.busiestDay?.commits ?? 1;
  const color = (commits: number) => {
    if (commits === 0) return '#2E2822';
    const level = Math.sqrt(commits / peak);
    if (level < 0.34) return colors.teal;
    return level < 0.67 ? colors.mango : colors.tomato;
  };
  return (
    <Poster background={colors.ink} accent={colors.mango}>
      <Rise>
        <Headline size={96} color={colors.paper} shadow={colors.teal}>
          Tu año, día por día
        </Headline>
      </Rise>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {MONTHS.map((month, index) => {
          const length = new Date(Date.UTC(stats.year, index + 1, 0)).getUTCDate();
          const reveal = interpolate(frame, [12 + index * 5, 24 + index * 5], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div key={month} style={{ display: 'flex', gap: GAP, opacity: reveal }}>
              <div
                style={{
                  width: LABEL_WIDTH - GAP,
                  fontFamily: fonts.mono,
                  fontSize: 26,
                  lineHeight: `${CELL + 18}px`,
                  color: colors.paper,
                }}
              >
                {month.slice(0, 3)}
              </div>
              {Array.from({ length }, (_, day) => {
                const date = `${stats.year}-${String(index + 1).padStart(2, '0')}-${String(day + 1).padStart(2, '0')}`;
                return (
                  <div
                    key={date}
                    style={{
                      width: CELL,
                      height: CELL + 18,
                      backgroundColor: color(byDate.get(date) ?? 0),
                      opacity: date > stats.periodEnd ? 0.25 : 1,
                    }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
      <Rise delay={70}>
        <Label color={colors.mango}>
          {plural(stats.activeDays, 'día', 'días')} metiendo código en {stats.year}
        </Label>
      </Rise>
    </Poster>
  );
}
