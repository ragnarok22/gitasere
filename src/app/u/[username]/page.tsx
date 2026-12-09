import Link from 'next/link';
import { Wrapped } from '../../../components/wrapped';
import { ERROR_MESSAGES } from '../../../shared/errors';
import { usernameSchema } from '../../../stats/username';

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props) {
  const parsed = usernameSchema.safeParse((await params).username);
  return { title: parsed.success ? `@${parsed.data} · GitAsere` : 'GitAsere' };
}

export default async function UserPage({ params }: Props) {
  const parsed = usernameSchema.safeParse(decodeURIComponent((await params).username));
  return (
    <main className="mx-auto min-h-dvh w-full max-w-5xl px-5 py-8 sm:px-8">
      <Link href="/" className="font-slab text-2xl text-tomato">
        GitAsere
      </Link>
      {parsed.success ? (
        <Wrapped key={parsed.data} username={parsed.data} />
      ) : (
        <p role="alert" className="mt-8 text-3xl font-bold">
          {ERROR_MESSAGES.invalid_username}
        </p>
      )}
    </main>
  );
}
