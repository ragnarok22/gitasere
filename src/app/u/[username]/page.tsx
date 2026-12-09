import type { Metadata } from 'next';
import Link from 'next/link';
import { GitAsereLogo } from '../../../components/gitasere-logo';
import { Wrapped } from '../../../components/wrapped';
import { ERROR_MESSAGES } from '../../../shared/errors';
import { usernameSchema } from '../../../stats/username';

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const parsed = usernameSchema.safeParse((await params).username);
  const robots = { index: false };
  if (!parsed.success) return { title: 'Usuario de GitHub no válido', robots };

  const title = `El año de @${parsed.data} en GitHub`;
  const description =
    'Un resumen en video de sus commits, rachas y repositorios públicos. Haz el tuyo en GitAsere.';

  return {
    title,
    description,
    robots,
    openGraph: {
      type: 'website',
      url: `/u/${parsed.data}`,
      siteName: 'GitAsere',
      locale: 'es_CU',
      title: `${title} | GitAsere`,
      description,
    },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function UserPage({ params }: Props) {
  const parsed = usernameSchema.safeParse((await params).username);
  return (
    <main className="mx-auto min-h-dvh w-full max-w-5xl px-5 py-8 sm:px-8">
      <Link href="/" className="inline-flex text-tomato">
        <GitAsereLogo />
      </Link>
      {parsed.success ? (
        <Wrapped key={parsed.data} url={`/api/stats/${parsed.data}`} username={parsed.data} />
      ) : (
        <p role="alert" className="mt-8 text-3xl font-bold">
          {ERROR_MESSAGES.invalid_username}
        </p>
      )}
    </main>
  );
}
