import { interpolate, useCurrentFrame } from 'remotion';
import { formatDay, MONTHS, plural } from '../../shared/format';
import { videoCopy } from '../copy';
import { Headline, Label, Poster, Rise } from '../primitives';
import { colors, fonts } from '../theme';
import type { SceneProps } from './types';

const CELL = 22;
const GAP = 4;
const LABEL_WIDTH = 94;

/** The scene tells the year in four chapters; these are the frames where each one starts. */
const CHAPTERS = { fill: 0, month: 60, streak: 105, day: 158 } as const;
type Chapter = keyof typeof CHAPTERS;

const chapterAt = (frame: number): Chapter =>
  frame >= CHAPTERS.day
    ? 'day'
    : frame >= CHAPTERS.streak
      ? 'streak'
      : frame >= CHAPTERS.month
        ? 'month'
        : 'fill';

/** Portrait calendar: one row per month, one cell per day. */
export function Calendar({ stats }: SceneProps) {
  const frame = useCurrentFrame();
  const chapter = chapterAt(frame);
  const copy = videoCopy(stats);
  const { busiestDay, busiestMonth, longestStreak } = stats;
  const byDate = new Map(stats.days.map((day) => [day.date, day.commits]));
  const peak = busiestDay?.commits ?? 1;

  const color = (commits: number) => {
    if (commits === 0) return '#2E2822';
    const level = Math.sqrt(commits / peak);
    if (level < 0.34) return colors.teal;
    return level < 0.67 ? colors.mango : colors.tomato;
  };

  const isLit = (date: string) => {
    switch (chapter) {
      case 'fill':
        return true;
      case 'month':
        return Number(date.slice(5, 7)) === busiestMonth?.month;
      case 'streak':
        return !!longestStreak && date >= longestStreak.start && date <= longestStreak.end;
      case 'day':
        return date === busiestDay?.date;
    }
  };

  const pop = interpolate(frame, [CHAPTERS.day, CHAPTERS.day + 6, CHAPTERS.day + 14], [1, 3, 2.2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const captions: Record<Chapter, { title: string; detail: string }> = {
    fill: {
      title: `${plural(stats.activeDays, 'día', 'días')} metiendo código`,
      detail: `Así se vio tu ${stats.year}`,
    },
    month: {
      title: copy.month,
      detail: `${plural(busiestMonth?.commits ?? 0, 'commit', 'commits')} ese mes`,
    },
    streak: {
      title: copy.streakTitle,
      detail:
        longestStreak && longestStreak.days > 1
          ? `${copy.streak}, del ${formatDay(longestStreak.start)} al ${formatDay(longestStreak.end)}`
          : copy.streak,
    },
    day: {
      title: 'Aquí diste más candela',
      detail: busiestDay
        ? `El ${formatDay(busiestDay.date)}, con ${plural(busiestDay.commits, 'commit', 'commits')}`
        : '',
    },
  };

  return (
    <Poster background={colors.ink} accent={colors.mango} transition="blocks">
      <Rise>
        <Headline size={96} color={colors.paper} shadow={colors.teal}>
          Tu año, día por día
        </Headline>
      </Rise>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {MONTHS.map((month, index) => {
          const length = new Date(Date.UTC(stats.year, index + 1, 0)).getUTCDate();
          const reveal = interpolate(frame, [8 + index * 3, 18 + index * 3], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const featured = chapter === 'month' && index + 1 === busiestMonth?.month;
          return (
            <div key={month} style={{ display: 'flex', gap: GAP, opacity: reveal }}>
              <div
                style={{
                  width: LABEL_WIDTH - GAP,
                  fontFamily: fonts.mono,
                  fontSize: featured ? 36 : 26,
                  lineHeight: `${CELL + 18}px`,
                  color: featured ? colors.mango : colors.paper,
                }}
              >
                {month.slice(0, 3)}
              </div>
              {Array.from({ length }, (_, day) => {
                const date = `${stats.year}-${String(index + 1).padStart(2, '0')}-${String(day + 1).padStart(2, '0')}`;
                const lit = isLit(date);
                const isPeak = chapter === 'day' && lit;
                return (
                  <div
                    key={date}
                    style={{
                      width: CELL,
                      height: CELL + 18,
                      backgroundColor: isPeak ? colors.paper : color(byDate.get(date) ?? 0),
                      // Empty days stay brighter so the grid does not vanish for quiet years.
                      opacity:
                        date > stats.periodEnd ? 0.15 : lit ? 1 : byDate.has(date) ? 0.25 : 0.65,
                      transform: isPeak ? `scale(${pop})` : 'none',
                    }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
      <div style={{ height: 300 }}>
        <Rise
          key={chapter}
          delay={chapter === 'fill' ? 30 : CHAPTERS[chapter]}
          distance={50}
          style={{ backgroundColor: colors.paper, padding: '28px 36px' }}
        >
          <Headline size={54} color={colors.tomato}>
            {captions[chapter].title}
          </Headline>
          <Label size={48}>{captions[chapter].detail}</Label>
        </Rise>
      </div>
    </Poster>
  );
}
