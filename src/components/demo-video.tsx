'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useState } from 'react';
import { Button } from './ui/button';

/** A still of the example video: a few kilobytes, against several hundred for the player. */
function DemoPoster({ onPlay }: { onPlay?: () => void }) {
  return (
    <div className="relative aspect-[9/16] w-full bg-tomato">
      <Image src="/demo-poster.webp" alt="" fill loading="eager" unoptimized />
      <div className="absolute inset-x-0 bottom-[18%] flex justify-center">
        <Button onClick={onPlay} disabled={!onPlay} variant="mango">
          {onPlay ? 'Ver el ejemplo' : 'Cargando…'}
        </Button>
      </div>
    </div>
  );
}

// Visitors on slow connections only download the player if they ask for it.
const DemoPlayer = dynamic(() => import('./demo-player'), {
  ssr: false,
  loading: () => <DemoPoster />,
});

export function DemoVideo() {
  const [isPlaying, setPlaying] = useState(false);
  return (
    <figure>
      <div className="rotate-2 border-4 border-ink shadow-[10px_10px_0_var(--color-ink)]">
        {isPlaying ? <DemoPlayer /> : <DemoPoster onPlay={() => setPlaying(true)} />}
      </div>
      <figcaption className="mt-6 bg-ink px-4 py-3 text-center text-xl leading-snug text-paper">
        Ejemplo con datos inventados. Súbele el volumen.
      </figcaption>
    </figure>
  );
}
