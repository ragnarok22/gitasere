import type { Metadata } from 'next';
import { DemoVideo } from '../components/demo-video';
import { GitAsereLogo } from '../components/gitasere-logo';
import { UsernameForm } from '../components/username-form';

const title = 'Resumen anual de GitHub en video | GitAsere';
const description =
  'Crea tu GitHub Wrapped en español: un video con tus commits, rachas y repositorios del año. Descárgalo en MP4, sin registro y solo con datos públicos.';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'GitAsere',
    locale: 'es_CU',
    title,
    description,
  },
  twitter: { card: 'summary_large_image' },
};

export default function Home() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-tomato">
      <div className="mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-x-16 gap-y-10 px-5 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-y-6">
        <div className="relative z-10 flex flex-col gap-6">
          <p className="text-paper">
            <GitAsereLogo />
          </p>
          <div>
            <p className="mb-3 text-2xl font-bold">¿Qué bolá, coder?</p>
            <h1 className="font-slab text-[clamp(2.375rem,5.5vw,4.5rem)] leading-[1.02] text-balance text-paper [text-shadow:0.06em_0.06em_0_var(--color-ink)]">
              Tu resumen anual de GitHub en video
            </h1>
            <p className="mt-4 text-3xl font-bold sm:text-4xl">Tu año en commits, pero cubaneao.</p>
          </div>
          <div className="max-w-2xl border-4 border-ink bg-paper p-5 shadow-[10px_10px_0_var(--color-ink)] sm:p-7">
            <UsernameForm />
            <p className="mt-4 text-xl leading-snug">
              Escribe tu usuario para ver tus commits, tu racha y tu repo de cabecera en un video
              vertical. Descárgalo en MP4, sin registro ni conectar tu cuenta. Solo usamos datos
              públicos.
            </p>
          </div>
        </div>
        {/* The width also follows the height of the window, so the whole phone stays in view. */}
        <div className="relative mx-auto w-[min(100%,340px,calc((100dvh-11rem)*9/16))] min-w-64 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div
            aria-hidden="true"
            className="sunburst absolute top-1/2 left-1/2 size-[60rem] -translate-x-1/2 -translate-y-1/2 lg:size-[75rem]"
          />
          <div className="relative">
            <DemoVideo />
          </div>
        </div>
        <footer className="relative z-10 max-w-md self-start bg-ink px-4 py-3 font-mono text-sm text-paper lg:col-start-1">
          Código abierto. No tenemos relación con GitHub.
        </footer>
      </div>
    </main>
  );
}
