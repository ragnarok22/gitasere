import { videoCopy } from '../copy';
import { Counter, Headline, Label, Poster, Rise } from '../primitives';
import { colors, fitSize } from '../theme';
import type { SceneProps } from './types';

export function Collaboration({ stats }: SceneProps) {
  return (
    <Poster background={colors.tomato} accent={colors.paper}>
      <Rise>
        <Headline size={96} color={colors.paper} shadow={colors.ink}>
          Y también echaste una mano
        </Headline>
      </Rise>
      {videoCopy(stats).collaborations.map(({ kind, value, label }, index) => (
        <Rise
          key={kind}
          delay={8 + index * 8}
          style={{
            backgroundColor: kind === 'pullRequests' ? colors.teal : colors.ink,
            padding: '36px 48px',
          }}
        >
          <Counter
            value={value}
            size={fitSize(String(value), 260, 0.56, 800)}
            color={colors.mango}
          />
          <Label color={colors.paper} size={72}>
            {label}
          </Label>
        </Rise>
      ))}
    </Poster>
  );
}
