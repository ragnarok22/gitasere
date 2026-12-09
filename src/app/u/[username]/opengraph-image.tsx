import { usernameSchema } from '../../../stats/username';
import { renderSocialCard, socialCardSize } from '../../social-card';

export const alt = 'GitAsere: un resumen anual de GitHub en video';
export const size = socialCardSize;
export const contentType = 'image/png';

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const parsed = usernameSchema.safeParse((await params).username);
  return renderSocialCard(parsed.data);
}
