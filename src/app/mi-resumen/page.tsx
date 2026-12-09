import type { Metadata } from 'next';
import Link from 'next/link';
import { GitAsereLogo } from '../../components/gitasere-logo';
import { PrivateWrapped } from '../../components/private-wrapped';

export const metadata: Metadata = {
  title: 'Tu año con repos privados',
  robots: { index: false },
};

export default function MyYearPage() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-5xl px-5 py-8 sm:px-8">
      <Link href="/" className="inline-flex text-tomato">
        <GitAsereLogo />
      </Link>
      <PrivateWrapped />
    </main>
  );
}
