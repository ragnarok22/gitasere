import { Headline, Label, Poster, Rise, useEnter } from '../primitives';
import { colors, fitSize, fonts } from '../theme';
import type { SceneProps } from './types';

const BAR_COLORS = [colors.mango, colors.tomato, colors.pink, colors.paper, colors.paper];

export function Languages({ stats }: SceneProps) {
  const grow = useEnter(14);
  const [top] = stats.languages;
  if (!top) return null;
  return (
    <Poster background={colors.ink} accent={colors.teal}>
      <Rise>
        <Label color={colors.paper}>Tu lenguaje de confianza</Label>
        <Headline size={fitSize(top.name, 150, 0.74)} color={colors.mango} shadow={colors.tomato}>
          {top.name}
        </Headline>
      </Rise>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 34 }}>
        {stats.languages.map((language, index) => (
          <Rise key={language.name} delay={8 + index * 5} distance={40}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Label color={colors.paper}>{language.name}</Label>
              <Label color={colors.paper}>{Math.round(language.share * 100)} %</Label>
            </div>
            <div style={{ height: 34, width: 900, backgroundColor: '#2E2822' }}>
              <div
                style={{
                  height: 34,
                  width: Math.max(8, 900 * language.share * grow),
                  backgroundColor: BAR_COLORS[index],
                }}
              />
            </div>
          </Rise>
        ))}
      </div>
      <Rise delay={40}>
        <div style={{ fontFamily: fonts.mono, fontSize: 28, lineHeight: 1.5, color: colors.paper }}>
          Estimado según el código de cada repo y los commits que hiciste en él.
        </div>
      </Rise>
    </Poster>
  );
}
