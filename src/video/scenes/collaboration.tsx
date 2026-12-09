import { Counter, Headline, Label, Poster, Rise } from '../primitives';
import { colors, fitSize } from '../theme';
import type { SceneProps } from './types';

export function Collaboration({ stats }: SceneProps) {
  const blocks = [
    { value: stats.pullRequests, label: 'pull requests', color: colors.teal },
    { value: stats.issues, label: 'issues', color: colors.ink },
  ];
  return (
    <Poster background={colors.tomato} accent={colors.paper}>
      <Rise>
        <Headline size={96} color={colors.paper} shadow={colors.ink}>
          Y también echaste una mano
        </Headline>
      </Rise>
      {blocks.map(({ value, label, color }, index) =>
        value === null ? null : (
          <Rise
            key={label}
            delay={8 + index * 8}
            style={{ backgroundColor: color, padding: '36px 48px' }}
          >
            <Counter
              value={value}
              size={fitSize(String(value), 260, 0.56, 800)}
              color={colors.mango}
            />
            <Label color={colors.paper} size={72}>
              {label} públicos
            </Label>
          </Rise>
        ),
      )}
    </Poster>
  );
}
