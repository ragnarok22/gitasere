import { siteUrl } from '../../site-url';

export const dynamic = 'force-static';

export function GET() {
  return Response.json(
    {
      entries: [
        {
          identifier: `urn:air:${siteUrl.hostname}:documentation:gitasere`,
          displayName: 'Guía de GitAsere',
          type: 'application/ld+json',
          description:
            'Guía pública para crear un resumen anual de GitHub en video y entender qué datos usa GitAsere.',
          representativeQueries: [
            '¿Cómo puedo crear un resumen anual de GitHub en español?',
            '¿Cómo descargo un video de mis commits de GitHub?',
            '¿Qué datos usa GitAsere para generar el resumen, también de repos privados?',
          ],
          data: {
            '@context': 'https://schema.org',
            '@type': 'DigitalDocument',
            name: 'Guía de GitAsere',
            url: new URL('/llms.txt', siteUrl).href,
            encodingFormat: 'text/plain',
            inLanguage: 'es',
            about: {
              '@type': 'WebApplication',
              name: 'GitAsere',
              url: new URL('/', siteUrl).href,
              inLanguage: 'es-CU',
            },
          },
        },
      ],
    },
    { headers: { 'Access-Control-Allow-Origin': '*' } },
  );
}
