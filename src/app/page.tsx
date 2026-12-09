import { DemoVideo } from '../components/demo-video';
import { UsernameForm } from '../components/username-form';

export default function Home() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-tomato">
      <div className="mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-x-16 gap-y-10 px-5 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-y-6">
        <div className="relative z-10 flex flex-col gap-6">
          <p className="font-slab text-2xl text-paper">GitAsere</p>
          <div>
            <h1 className="font-slab text-[clamp(3.75rem,min(14vw,15dvh),7.5rem)] leading-[0.98] text-paper [text-shadow:0.06em_0.06em_0_var(--color-ink)]">
              ¿Qué bolá,
              <br />
              coder?
            </h1>
            <p className="mt-4 text-3xl font-bold sm:text-4xl">Tu año en GitHub, pero cubaneao.</p>
          </div>
          <div className="max-w-2xl border-4 border-ink bg-paper p-5 shadow-[10px_10px_0_var(--color-ink)] sm:p-7">
            <UsernameForm />
            <p className="mt-4 text-xl leading-snug">
              Sale un video vertical con tus commits, tu racha y tu repo de cabecera. Sin registro,
              sin conectar tu cuenta y solo con datos públicos.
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
