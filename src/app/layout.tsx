import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import './globals.css';

const alfa = localFont({
  src: '../../public/fonts/alfa-slab-one-latin-400-normal.woff2',
  variable: '--font-alfa',
});
const shoulders = localFont({
  src: [
    { path: '../../public/fonts/big-shoulders-display-latin-700-normal.woff2', weight: '700' },
    { path: '../../public/fonts/big-shoulders-display-latin-900-normal.woff2', weight: '900' },
  ],
  variable: '--font-shoulders',
});
const plex = localFont({
  src: '../../public/fonts/ibm-plex-mono-latin-500-normal.woff2',
  variable: '--font-plex',
});

export const metadata: Metadata = {
  title: 'GitAsere · Tu año en GitHub, pero cubaneao',
  description:
    'Pon tu username de GitHub y llévate un video con tu año en commits. Sin registro y solo con datos públicos.',
};

export const viewport: Viewport = { themeColor: '#dd3f26' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${alfa.variable} ${shoulders.variable} ${plex.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
