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
        {/* The ring is padding and the image rounds itself: the browser renderer does not clip
            a child to the inner radius of a bordered box. */}
        <div
          style={{
            width: 500,
            height: 500,
            padding: 22,
            borderRadius: 250,
            backgroundColor: colors.ink,
            transform: `scale(${pop})`,
          }}
        >
          <Img
            src={avatarUrl}
            style={{ width: 456, height: 456, borderRadius: 228, objectFit: 'cover' }}
          />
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
