import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const socialCardSize = { width: 1200, height: 630 };

async function loadFonts() {
  // ImageResponse supports WOFF, while the site uses the smaller WOFF2 versions.
  const fontDir = join(process.cwd(), 'public/fonts');
  const [alfa, plex] = await Promise.all([
    readFile(join(fontDir, 'alfa-slab-one-latin-400-normal.woff')),
    readFile(join(fontDir, 'ibm-plex-mono-latin-500-normal.woff')),
  ]);
  return [
    { name: 'Alfa Slab One', data: alfa },
    { name: 'IBM Plex Mono', data: plex },
  ];
}

export async function renderSocialCard(username?: string) {
  const caption = username ? `@${username}` : 'TU AÑO, PERO CUBANEAO.';

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        padding: 28,
        backgroundColor: '#dd3f26',
        color: '#f2e6cc',
        fontFamily: 'Alfa Slab One',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          width: '100%',
          padding: '36px 44px',
          border: '4px solid #f2e6cc',
        }}
      >
        <div style={{ fontSize: 36 }}>GitAsere</div>
        <svg
          width="182"
          height="182"
          viewBox="0 0 182 182"
          style={{ position: 'absolute', right: 65, top: 84, transform: 'rotate(9deg)' }}
          aria-hidden="true"
        >
          <rect x="10" y="10" width="172" height="172" fill="#17130f" />
          <rect
            x="2"
            y="2"
            width="172"
            height="172"
            fill="#f2e6cc"
            stroke="#17130f"
            strokeWidth="4"
          />
          <path fill="#ec8fa6" d="M18 18h42v42H18z M18 67h42v42H18z M116 116h42v42h-42z" />
          <path fill="#f4a62a" d="M67 18h42v42H67z M116 67h42v42h-42z M18 116h42v42H18z" />
          <path fill="#0d6e6e" d="M116 18h42v42h-42z M67 67h42v42H67z M67 116h42v42H67z" />
        </svg>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            fontSize: 112,
            lineHeight: 1,
            textShadow: '7px 7px #17130f',
          }}
        >
          <span>Tu año</span>
          <span>en GitHub</span>
        </div>
        <div
          style={{
            alignSelf: 'flex-start',
            padding: '12px 22px',
            backgroundColor: '#17130f',
            color: '#f4a62a',
            fontFamily: 'IBM Plex Mono',
            fontSize: Math.min(38, 1500 / caption.length),
          }}
        >
          {caption}
        </div>
      </div>
    </div>,
    { ...socialCardSize, fonts: await loadFonts() },
  );
}
