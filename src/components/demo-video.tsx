'use client';

import dynamic from 'next/dynamic';

const DemoPlayer = dynamic(() => import('./demo-player'), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full bg-ink" />,
});

export function DemoVideo() {
  return (
    <figure>
      <div className="rotate-2 border-4 border-ink shadow-[10px_10px_0_var(--color-ink)]">
        <DemoPlayer />
      </div>
      <figcaption className="mt-6 bg-ink px-4 py-3 text-center text-xl leading-snug text-paper">
        Ejemplo con datos inventados. Súbele el volumen.
      </figcaption>
    </figure>
  );
}
