import { formatDay } from '../../shared/format';
import { videoCopy } from '../copy';
import { Counter, Headline, Label, Poster, Rise, Sunburst } from '../primitives';
import { colors, fitSize } from '../theme';
import type { SceneProps } from './types';

export function Streak({ stats }: SceneProps) {
  const copy = videoCopy(stats);
  const streak = stats.longestStreak;
  const days = streak?.days ?? 0;
  return (
    <Poster
      background={colors.mango}
      accent={colors.tomato}
      decoration={<Sunburst color={colors.tomato} x={540} y={900} size={1750} />}
    >
      <Rise>
        <Headline size={88}>{copy.streakTitle}</Headline>
      </Rise>
      <Rise
        delay={6}
        style={{
          alignSelf: 'center',
          width: 640,
          height: 640,
          borderRadius: 320,
          backgroundColor: colors.ink,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Counter value={days} size={fitSize(String(days), 380, 0.56, 520)} color={colors.paper} />
        <Label color={colors.mango} size={64}>
          {days === 1 ? 'día de racha' : 'días de racha'}
        </Label>
      </Rise>
      <Rise delay={30} style={{ backgroundColor: colors.paper, padding: '28px 36px' }}>
        <Label>{copy.streak}</Label>
        {streak && days > 1 && (
          <Label size={44} color={colors.teal}>
            Del {formatDay(streak.start)} al {formatDay(streak.end)}
          </Label>
        )}
      </Rise>
    </Poster>
  );
}
