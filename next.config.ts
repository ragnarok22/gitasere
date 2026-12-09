import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['@remotion/bundler', '@remotion/renderer'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      // Files in public/ are revalidated on every visit by default, a round trip each on a slow
      // link. Their names carry no hash, so they are cached for a week, not forever.
      {
        source: '/:file(fonts/.*|textures/.*|audio/.*|demo-poster.webp|demo-avatar.svg)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' },
        ],
      },
    ];
  },
};

export default nextConfig;
