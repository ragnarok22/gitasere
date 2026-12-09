import { plural } from '../../shared/format';
import { Headline, Label, Poster, Rise, Sunburst } from '../primitives';
import { colors, fonts, nameSize } from '../theme';
import type { SceneProps } from './types';

export function Repo({ stats }: SceneProps) {
  const repo = stats.topRepo;
  if (!repo) return null;
  const [owner = '', name = ''] = repo.name.split('/');
  return (
    <Poster
      background={colors.paper}
      accent={colors.tomato}
      decoration={<Sunburst color={colors.pink} x={1040} y={170} size={900} />}
    >
      <Rise>
        <Headline size={92}>Tu repo de cabecera</Headline>
      </Rise>
      <Rise
        delay={10}
        style={{
          backgroundColor: colors.teal,
          border: `14px solid ${colors.ink}`,
          padding: '56px 40px',
        }}
      >
        <div style={{ fontFamily: fonts.mono, fontSize: 40, color: colors.mango }}>{owner}/</div>
        <Headline
          size={nameSize(name, 130, 790)}
          color={colors.paper}
          shadow={colors.ink}
          style={{ overflowWrap: 'anywhere' }}
        >
          {name}
        </Headline>
      </Rise>
      <Rise delay={26}>
        <Label size={80} style={{ fontWeight: 900 }}>
          {plural(repo.commits, 'commit', 'commits')} ahí
        </Label>
        <Label>Ese repo ya te dice «mi socio»</Label>
      </Rise>
    </Poster>
  );
}
