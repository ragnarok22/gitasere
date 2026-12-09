import { interpolate, useCurrentFrame } from 'remotion';
import { formatDay, plural } from '../../shared/format';
import { videoCopy } from '../copy';
import { Headline, Label, Poster, Rise, useEnter } from '../primitives';
import { CUES } from '../scene-plan';
import { colors, fonts } from '../theme';
import type { SceneProps } from './types';

const RUN_AT = CUES.fridayStamp;

/** Friday joke: an imaginary workflow judges the real commits made on that day. */
export function Friday({ stats }: SceneProps) {
  const frame = useCurrentFrame();
  const copy = videoCopy(stats);
  const { commits, busiest } = stats.fridays;
  const blocked = commits > 0;
  const done = frame >= RUN_AT;
  const stamp = useEnter(RUN_AT);
  const status = !done ? colors.mango : blocked ? colors.tomato : '#2F9E5B';
  const steps = [
    ['Revisar el almanaque', 'viernes detectado'],
    ['Contar tus commits de viernes', String(commits)],
    ['Desplegar a producción', blocked ? 'cancelado' : 'ni lo intentaste'],
  ] as const;
  return (
    <Poster background={colors.pink} accent={colors.ink} transition="diagonal">
      <Rise>
        <Headline size={96} shadow={colors.paper}>
          {copy.fridayTitle}
        </Headline>
      </Rise>
      <Rise delay={6} style={{ backgroundColor: colors.ink, border: `10px solid ${colors.ink}` }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 28,
            padding: '30px 32px',
            borderBottom: `4px solid ${colors.paper}`,
          }}
        >
          <div style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: status }} />
          <div style={{ fontFamily: fonts.mono, color: colors.paper }}>
            <div style={{ fontSize: 30 }}>no-despliegues-los-viernes.yml</div>
            <div style={{ fontSize: 24, color: colors.mango }}>workflow imaginario, de relajo</div>
          </div>
        </div>
        {steps.map(([name, result], index) => (
          <div
            key={name}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '26px 32px',
              fontFamily: fonts.mono,
              fontSize: 27,
              color: colors.paper,
              opacity: interpolate(frame, [14 + index * 9, 20 + index * 9], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
            }}
          >
            <div>{name}</div>
            <div style={{ color: index === 2 ? status : colors.mango }}>{result}</div>
          </div>
        ))}
      </Rise>
      <div
        style={{
          alignSelf: 'center',
          border: `12px solid ${blocked ? colors.tomato : colors.teal}`,
          backgroundColor: colors.paper,
          padding: '14px 40px',
          opacity: done ? 1 : 0,
          transform: `rotate(-5deg) scale(${2 - Math.min(1, stamp)})`,
        }}
      >
        <Headline size={56} color={blocked ? colors.tomato : colors.teal}>
          {blocked ? 'DEPLOY CANCELADO' : 'FIN DE SEMANA A SALVO'}
        </Headline>
      </div>
      <Rise delay={46}>
        <Label>{copy.friday}</Label>
        {busiest && (
          <Label size={44}>
            {plural(commits, 'commit', 'commits')} en viernes. El más caliente:{' '}
            {formatDay(busiest.date)} ({busiest.commits})
          </Label>
        )}
      </Rise>
    </Poster>
  );
}
