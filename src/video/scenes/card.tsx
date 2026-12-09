import { Img, useCurrentFrame } from 'remotion';
import { formatNumber, plural, weekdayName } from '../../shared/format';
import { cardName, personaCopy, videoCopy } from '../copy';
import { Headline, Label, Poster, Rise, Sunburst, useEnter } from '../primitives';
import { CUES } from '../scene-plan';
import { colors, fonts, nameSize } from '../theme';
import type { SceneProps } from './types';

/** Decorative bars derived from the username, like the code on a real card. */
const barcode = (username: string) =>
  Array.from({ length: 42 }, (_, index) => ({
    key: index,
    width: 3 + ((username.charCodeAt(index % username.length) + index * 7) % 4) * 3,
  }));

/** The shareable closing frame: a "coder card" with the year on it. */
export function Card({ stats, avatarUrl }: SceneProps) {
  const frame = useCurrentFrame();
  const enter = useEnter(6);
  const stamp = useEnter(CUES.cardStamp);
  const copy = videoCopy(stats);
  const { title } = personaCopy(stats);
  const handle = `@${stats.username}`;
  const name = cardName(stats);
  const [topRepo] = stats.topRepos;

  // Zeros are left out: the card shows what happened, not what did not.
  const fields = [
    stats.totalCommits > 0 && ['Commits', formatNumber(stats.totalCommits)],
    stats.reposCount > 0 && ['Repos', formatNumber(stats.reposCount)],
    stats.longestStreak && ['Mejor racha', plural(stats.longestStreak.days, 'día', 'días')],
    stats.favoriteWeekday !== null && ['Día favorito', weekdayName(stats.favoriteWeekday)],
    !!stats.pullRequests && ['Pull requests', formatNumber(stats.pullRequests)],
    stats.languages[0] && ['Lenguaje', stats.languages[0].name],
  ].filter((field) => Array.isArray(field)) as [string, string][];

  const fieldName = { fontFamily: fonts.mono, fontSize: 24, color: colors.teal };

  return (
    <Poster
      background={colors.teal}
      accent={colors.mango}
      transition="blocks"
      decoration={<Sunburst color="#11807F" x={540} y={760} size={2300} />}
    >
      <Rise>
        <Headline size={68} color={colors.paper} shadow={colors.ink}>
          {copy.outro}
        </Headline>
      </Rise>
      <div
        style={{
          backgroundColor: colors.paper,
          border: `10px solid ${colors.ink}`,
          borderRadius: 32,
          overflow: 'hidden',
          transform: `translateY(${(1 - enter) * 1400}px) rotate(${-2 * enter}deg)`,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '22px 34px',
            backgroundColor: colors.tomato,
            // Card radius minus its border: the browser renderer does not clip children to it.
            borderRadius: '22px 22px 0 0',
          }}
        >
          <Headline size={48} color={colors.paper} shadow={colors.ink}>
            Carnet de coder
          </Headline>
          <Headline size={48} color={colors.paper}>
            {stats.year}
          </Headline>
        </div>
        <div style={{ display: 'flex', gap: 30, padding: '32px 34px 20px' }}>
          <div style={{ width: 270, height: 320, border: `6px solid ${colors.ink}` }}>
            <Img src={avatarUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ width: 500 }}>
            <div style={fieldName}>Nombre</div>
            <Headline size={nameSize(name, 50, 500)} style={{ overflowWrap: 'anywhere' }}>
              {name}
            </Headline>
            <div style={{ ...fieldName, color: colors.ink, marginBottom: 20 }}>{handle}</div>
            <div style={fieldName}>Categoría</div>
            <Headline size={48} color={colors.tomato}>
              {title}
            </Headline>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', padding: '0 34px' }}>
          {fields.map(([label, value]) => (
            <div
              key={label}
              style={{ width: 400, padding: '14px 0', borderTop: `3px solid ${colors.ink}` }}
            >
              <div style={fieldName}>{label}</div>
              <Label size={52} style={{ fontWeight: 900 }}>
                {value}
              </Label>
            </div>
          ))}
        </div>
        {topRepo && (
          <div
            style={{ margin: '0 34px', padding: '14px 0', borderTop: `3px solid ${colors.ink}` }}
          >
            <div style={fieldName}>Repo de cabecera</div>
            <Label size={44} style={{ overflowWrap: 'anywhere' }}>
              {topRepo.name}
            </Label>
          </div>
        )}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '24px 34px 30px',
          }}
        >
          <div>
            <div style={{ display: 'flex', gap: 5, height: 64 }}>
              {barcode(stats.username).map(({ key, width }) => (
                <div key={key} style={{ width, height: 64, backgroundColor: colors.ink }} />
              ))}
            </div>
            <div style={{ ...fieldName, color: colors.ink, marginTop: 8 }}>
              Válido hasta el próximo commit
            </div>
          </div>
          <div
            style={{
              border: `8px solid ${colors.tomato}`,
              padding: '6px 18px',
              opacity: frame >= CUES.cardStamp ? 1 : 0,
              transform: `rotate(-12deg) scale(${2 - Math.min(1, stamp)})`,
            }}
          >
            <Headline size={36} color={colors.tomato}>
              {copy.stamp}
            </Headline>
          </div>
        </div>
      </div>
      <Rise delay={52}>
        <Headline
          size={52}
          color={colors.mango}
          shadow={colors.ink}
          style={{ textAlign: 'center' }}
        >
          Saca el tuyo en GitAsere
        </Headline>
      </Rise>
    </Poster>
  );
}
