import { useCurrentFrame } from 'remotion';
import { personaCopy } from '../copy';
import { Headline, Label, Poster, Rise, Sunburst, useEnter } from '../primitives';
import { CUES } from '../scene-plan';
import { colors } from '../theme';
import type { SceneProps } from './types';

/** A short drum roll, then the persona lands like a stamp. */
export function Persona({ stats }: SceneProps) {
  const frame = useCurrentFrame();
  const { title, reason } = personaCopy(stats);
  const stamp = useEnter(CUES.personaReveal);
  const revealed = frame >= CUES.personaReveal;
  return (
    <Poster
      background={colors.tomato}
      accent={colors.ink}
      transition="split"
      decoration={
        revealed ? <Sunburst color={colors.mango} x={540} y={900} size={2200} /> : undefined
      }
    >
      <Rise>
        <Headline size={80} color={colors.paper} shadow={colors.ink}>
          Tu personaje del año
        </Headline>
      </Rise>
      <div style={{ height: 620, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {revealed ? (
          <div
            style={{
              width: 860,
              padding: '50px 20px',
              textAlign: 'center',
              backgroundColor: colors.paper,
              border: `18px solid ${colors.ink}`,
              transform: `rotate(-5deg) scale(${2 - Math.min(1, stamp)})`,
            }}
          >
            <Headline size={118} color={colors.tomato} shadow={colors.ink}>
              {title}
            </Headline>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 50 }}>
            {[0, 1, 2].map((dot) => (
              <div
                key={dot}
                style={{
                  width: 90,
                  height: 90,
                  borderRadius: 45,
                  backgroundColor: colors.paper,
                  transform: `translateY(${frame > 8 + dot * 8 ? -40 : 0}px)`,
                  opacity: frame > 8 + dot * 8 ? 1 : 0.35,
                }}
              />
            ))}
          </div>
        )}
      </div>
      <Rise delay={CUES.personaReveal + 10} style={{ backgroundColor: colors.ink, padding: 36 }}>
        <Label color={colors.paper}>{reason}</Label>
      </Rise>
    </Poster>
  );
}
