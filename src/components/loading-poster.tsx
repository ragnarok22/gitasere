'use client';

import { useEffect, useState } from 'react';

const MESSAGES = [
  'Contando tus commits uno por uno…',
  'Preguntándole a git blame quién fue…',
  'Revisando si desplegaste un viernes…',
  'Perdonando tus «cambios varios»…',
  'Colando un café mientras GitHub contesta…',
  'Desempolvando tus ramas olvidadas…',
  'Buscando el «ahora sí, de verdad»…',
];

const MESSAGE_MS = 2200;
const CELLS = Array.from({ length: 48 }, (_, index) => index);
const CELL_COLORS = ['bg-tomato', 'bg-mango', 'bg-teal', 'bg-pink'];

/**
 * Waiting screen. GitHub gives no progress for these queries, so nothing here pretends to measure
 * it: the squares and the jokes only show that something is happening.
 */
export function LoadingPoster({ username }: { username?: string }) {
  const [message, setMessage] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setMessage((current) => (current + 1) % MESSAGES.length),
      MESSAGE_MS,
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative mt-8 overflow-hidden border-4 border-ink bg-tomato shadow-[10px_10px_0_var(--color-ink)]">
      <div
        aria-hidden="true"
        className="sunburst absolute top-1/2 left-1/2 -mt-[60rem] -ml-[60rem] size-[120rem] motion-safe:animate-[spin_40s_linear_infinite]"
      />
      <div className="relative flex min-h-[65dvh] flex-col items-center justify-center gap-8 px-4 py-10 text-center">
        <p
          role="status"
          className="max-w-full -rotate-2 break-words border-4 border-ink bg-paper px-6 py-4 font-slab text-3xl leading-tight sm:text-5xl"
        >
          Aguanta ahí,
          <span className="block text-tomato">{username ? `@${username}` : 'asere'}</span>
        </p>

        <div
          aria-hidden="true"
          className="grid grid-cols-12 gap-1.5 border-4 border-ink bg-ink p-2"
        >
          {CELLS.map((cell) => (
            <div
              key={cell}
              className={`size-4 motion-safe:animate-[cell-wave_1.6s_ease-in-out_infinite] sm:size-6 ${CELL_COLORS[(cell * 7) % CELL_COLORS.length]}`}
              // The delay follows the diagonals, so the wave sweeps across the calendar.
              style={{ animationDelay: `${((cell % 12) + Math.floor(cell / 12)) * 90}ms` }}
            />
          ))}
        </div>

        {/* Decorative: reading every new joke aloud would be tiresome. */}
        <p
          key={message}
          aria-hidden="true"
          className="max-w-md bg-ink px-5 py-3 text-2xl font-bold text-paper motion-safe:animate-[pop-in_300ms_ease-out]"
        >
          {MESSAGES[message]}
        </p>
      </div>
    </div>
  );
}
