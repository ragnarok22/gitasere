import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import './globals.css';
import { siteUrl } from './site-url';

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
  metadataBase: siteUrl,
  title: { default: 'GitAsere', template: '%s | GitAsere' },
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon', sizes: '16x16 32x32 48x48' },
      { url: '/gitasere-logo.svg', type: 'image/svg+xml', sizes: 'any' },
    ],
    apple: { url: '/apple-touch-icon.png', type: 'image/png', sizes: '180x180' },
  },
};

export const viewport: Viewport = { themeColor: '#dd3f26' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${alfa.variable} ${shoulders.variable} ${plex.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
