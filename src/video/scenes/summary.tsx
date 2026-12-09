import { Img } from 'remotion';
import { formatNumber } from '../../shared/format';
import { videoCopy } from '../copy';
import { Headline, Label, Poster, Rise, Sunburst } from '../primitives';
import { colors, fitSize, fonts, nameSize } from '../theme';
import type { SceneProps } from './types';

export function Summary({ stats, avatarUrl }: SceneProps) {
  const handle = `@${stats.username}`;
  const rows: [string, string][] = [
    ['commits', formatNumber(stats.totalCommits)],
    ['repos', formatNumber(stats.reposCount)],
    ['racha', `${formatNumber(stats.longestStreak?.days ?? 0)} d`],
    ['commits en viernes', formatNumber(stats.fridays.commits)],
    ...(stats.pullRequests === null
      ? []
      : [['pull requests', formatNumber(stats.pullRequests)] as [string, string]]),
    ...(stats.languages[0] ? [['lenguaje', stats.languages[0].name] as [string, string]] : []),
  ];
  return (
    <Poster
      background={colors.teal}
      accent={colors.mango}
      decoration={<Sunburst color="#11807F" x={540} y={420} size={1900} />}
    >
      <Rise style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
        <div
          style={{
            width: 170,
            height: 170,
            borderRadius: 85,
            overflow: 'hidden',
            border: `10px solid ${colors.ink}`,
          }}
        >
          <Img src={avatarUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ width: 698 }}>
          <Headline
            size={nameSize(handle, 64, 690)}
            color={colors.paper}
            style={{ overflowWrap: 'anywhere' }}
          >
            {handle}
          </Headline>
          <Label color={colors.mango}>Resumen {stats.year}</Label>
        </div>
      </Rise>
      <Rise delay={6}>
        <Headline size={80} color={colors.paper} shadow={colors.ink}>
          {videoCopy(stats).outro}
        </Headline>
      </Rise>
      <Rise delay={14} style={{ backgroundColor: colors.paper, padding: '10px 40px' }}>
        {rows.map(([label, value], index) => (
          <div
            key={label}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '14px 0',
              borderTop: index === 0 ? 'none' : `3px solid ${colors.ink}`,
            }}
          >
            <Label size={46}>{label}</Label>
            <div
              style={{
                fontFamily: fonts.slab,
                fontSize: fitSize(value, 56, 0.72, 380),
                color: colors.tomato,
              }}
            >
              {value}
            </div>
          </div>
        ))}
      </Rise>
      <Rise delay={26}>
        <Label color={colors.paper}>Nos vemos en el próximo commit, asere.</Label>
        <div style={{ fontFamily: fonts.slab, fontSize: 54, color: colors.mango, marginTop: 20 }}>
          GitAsere
        </div>
      </Rise>
    </Poster>
  );
}
