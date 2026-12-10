import type { Metadata } from 'next';
import Link from 'next/link';
import { GitAsereLogo } from '../components/gitasere-logo';
import { buttonVariants } from '../components/ui/button-variants';

export const metadata: Metadata = {
  title: '404: Página no encontrada',
};

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5 py-8 sm:px-8">
      <header className="text-tomato">
        <GitAsereLogo />
      </header>

      <div className="grid flex-1 content-center gap-10 pt-10 pb-4 md:grid-cols-2 md:items-center md:gap-14 md:py-12">
        <div>
          <p className="mb-4 font-mono text-sm font-medium tracking-widest uppercase">Error 404</p>
          <h1 className="max-w-lg font-slab text-[clamp(2.25rem,5.5vw,4rem)] leading-[1.05] text-balance">
            Asere, esa página no está.
          </h1>
          <p className="mt-4 max-w-sm text-2xl leading-snug font-bold">
            Puede que el enlace esté roto o que la página haya cambiado de dirección.
          </p>
          <Link href="/" className={buttonVariants({ className: 'mt-6 gap-3 hover:bg-teal' })}>
            <span aria-hidden="true">←</span>
            Volver al inicio
          </Link>
        </div>

        <div
          aria-hidden="true"
          className="order-first border-4 border-ink bg-mango p-4 shadow-[8px_8px_0_var(--color-ink)] sm:p-6 md:order-0"
        >
          <div className="flex items-center justify-between border-b-2 border-ink pb-3 font-mono text-xs tracking-wider">
            <span>ESTADO DE LA RUTA</span>
            <span className="size-3 border-2 border-ink bg-tomato" />
          </div>
          <div className="relative grid min-h-36 place-items-center sm:min-h-52">
            <div className="absolute inset-0 bg-[radial-gradient(circle,var(--color-ink)_1px,transparent_1px)] bg-size-[16px_16px] opacity-20" />
            <span className="relative font-slab text-[clamp(4.5rem,17vw,8.75rem)] leading-none [text-shadow:0.05em_0.05em_0_var(--color-paper)] md:text-[clamp(5rem,12vw,8.75rem)]">
              404
            </span>
          </div>
          <p className="border-t-2 border-ink pt-3 font-mono text-xs tracking-wider">
            HTTP / NOT FOUND
          </p>
        </div>
      </div>
    </main>
  );
}
