import { plural } from '../../shared/format';
import { Headline, Label, Poster, Rise, Sunburst, useEnter } from '../primitives';
import { colors, fonts, nameSize } from '../theme';
import type { SceneProps } from './types';

const PLACES = [
  { background: colors.teal, text: colors.paper, rank: colors.mango, name: 84, delay: 36 },
  { background: colors.ink, text: colors.paper, rank: colors.pink, name: 66, delay: 18 },
  { background: colors.mango, text: colors.ink, rank: colors.tomato, name: 66, delay: 6 },
] as const;

/** Countdown to the favourite repository: third place shows up first. */
export function Repos({ stats }: SceneProps) {
  const grow = useEnter(40);
  const peak = stats.topRepos[0]?.commits ?? 1;
  return (
    <Poster
      background={colors.paper}
      accent={colors.tomato}
      transition="diagonal"
      decoration={<Sunburst color={colors.pink} x={1040} y={170} size={900} />}
    >
      <Rise>
        <Headline size={92}>
          {stats.topRepos.length > 1 ? 'Tus repos de cabecera' : 'Tu repo de cabecera'}
        </Headline>
      </Rise>
      {stats.topRepos.map((repo, index) => {
        const place = PLACES[index] ?? PLACES[2];
        // Private repositories have a placeholder for a name, with no owner to show above it.
        const [owner, name = ''] = repo.isPrivate ? ['', repo.name] : repo.name.split('/');
        return (
          <Rise
            key={repo.name}
            delay={place.delay}
            style={{
              display: 'flex',
              gap: 32,
              backgroundColor: place.background,
              padding: '30px 36px',
            }}
          >
            <div style={{ width: 90, fontFamily: fonts.slab, fontSize: 110, color: place.rank }}>
              {index + 1}
            </div>
            <div style={{ width: 706 }}>
              <div style={{ fontFamily: fonts.mono, fontSize: 30, color: place.text }}>
                {owner ? `${owner}/` : 'en privado'}
              </div>
              <Headline
                size={nameSize(name, place.name, 700)}
                color={place.text}
                style={{ overflowWrap: 'anywhere' }}
              >
                {name}
              </Headline>
              <div
                style={{
                  height: 16,
                  marginTop: 14,
                  width: Math.max(16, (repo.commits / peak) * 706 * grow),
                  backgroundColor: place.rank,
                }}
              />
              <Label color={place.text} size={44}>
                {plural(repo.commits, 'commit', 'commits')}
              </Label>
            </div>
          </Rise>
        );
      })}
    </Poster>
  );
}
