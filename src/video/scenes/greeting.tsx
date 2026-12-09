import { Img } from 'remotion';
import { Headline, Label, Poster, Rise, Sunburst, useEnter } from '../primitives';
import { colors, nameSize } from '../theme';
import type { SceneProps } from './types';

export function Greeting({ stats, avatarUrl }: SceneProps) {
  const pop = useEnter(8);
  // The question mark takes part in the sizing, or it wraps onto a line of its own.
  const handle = `@${stats.username}?`;
  return (
    <Poster
      background={colors.tomato}
      accent={colors.mango}
      decoration={<Sunburst color={colors.mango} x={540} y={640} size={1900} />}
    >
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div
          style={{
            width: 500,
            height: 500,
            borderRadius: 250,
            overflow: 'hidden',
            border: `22px solid ${colors.ink}`,
            backgroundColor: colors.paper,
            transform: `scale(${pop})`,
          }}
        >
          <Img src={avatarUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
      </div>
      <Rise delay={14}>
        <Headline size={116} color={colors.paper} shadow={colors.ink}>
          ¿Qué bolá,
        </Headline>
        <Headline
          size={nameSize(handle, 116)}
          color={colors.paper}
          shadow={colors.ink}
          style={{ overflowWrap: 'anywhere' }}
        >
          {handle}
        </Headline>
      </Rise>
      <Rise delay={32} style={{ backgroundColor: colors.ink, padding: '28px 36px' }}>
        <Label color={colors.paper}>Vamos a ver qué hiciste en {stats.year}</Label>
      </Rise>
    </Poster>
  );
}
