import { renderSocialCard, socialCardSize } from './social-card';

export const alt = 'GitAsere: tu resumen anual de GitHub en video';
export const size = socialCardSize;
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return renderSocialCard();
}
