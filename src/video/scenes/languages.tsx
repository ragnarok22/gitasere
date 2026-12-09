import { Headline, Label, Poster, Rise, useEnter } from '../primitives';
import { colors, fitSize, fonts } from '../theme';
import type { SceneProps } from './types';

const BLOCKS = [
  { background: colors.mango, text: colors.ink },
  { background: colors.tomato, text: colors.paper },
  { background: colors.pink, text: colors.ink },
  { background: colors.teal, text: colors.paper },
  { background: colors.paper, text: colors.ink },
] as const;

const STACK_HEIGHT = 760;
const MIN_BLOCK = 80;

/** One tower of blocks, each as tall as its language's share. */
export function Languages({ stats }: SceneProps) {
  const grow = useEnter(8);
  const [top] = stats.languages;
  if (!top) return null;
  const total = stats.languages.reduce((sum, language) => sum + language.share, 0);
  const spare = STACK_HEIGHT - MIN_BLOCK * stats.languages.length;
  return (
    <Poster background={colors.ink} accent={colors.teal} transition="iris">
      <Rise>
        <Label color={colors.paper}>Tu lenguaje de confianza</Label>
        <Headline size={fitSize(top.name, 150, 0.74)} color={colors.mango} shadow={colors.tomato}>
          {top.name}
        </Headline>
      </Rise>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {stats.languages.map((language, index) => {
          const block = BLOCKS[index] ?? BLOCKS[4];
          return (
            <Rise key={language.name} delay={6 + index * 4} distance={40}>
              <div
                style={{
                  height: MIN_BLOCK + (language.share / total) * spare * grow,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0 36px',
                  backgroundColor: block.background,
                }}
              >
                <Label color={block.text}>{language.name}</Label>
                <Label color={block.text}>{Math.round(language.share * 100)} %</Label>
              </div>
            </Rise>
          );
        })}
      </div>
      <Rise delay={30}>
        <div style={{ fontFamily: fonts.mono, fontSize: 28, lineHeight: 1.5, color: colors.paper }}>
          Estimado según el código de cada repo y los commits que hiciste en él.
        </div>
      </Rise>
    </Poster>
  );
}
