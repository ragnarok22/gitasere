import { UsernameForm } from '../components/username-form';

export default function Home() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-tomato">
      <div
        aria-hidden="true"
        className="sunburst absolute -right-[60vmax] -bottom-[60vmax] size-[120vmax]"
      />
      <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between gap-12 px-5 py-8 sm:px-8">
        <p className="font-slab text-2xl text-paper">GitAsere</p>
        <div>
          <h1 className="font-slab text-[clamp(3.75rem,14vw,10.5rem)] leading-[0.98] text-paper [text-shadow:0.06em_0.06em_0_var(--color-ink)]">
            ¿Qué bolá,
            <br />
            coder?
          </h1>
          <p className="mt-6 text-3xl font-bold sm:text-4xl">Tu año en GitHub, pero cubaneao.</p>
        </div>
        <div className="max-w-2xl border-4 border-ink bg-paper p-5 shadow-[10px_10px_0_var(--color-ink)] sm:p-7">
          <UsernameForm />
          <p className="mt-4 text-xl leading-snug">
            Sale un video vertical con tus commits, tu racha y tu repo de cabecera. Sin registro,
            sin conectar tu cuenta y solo con datos públicos.
          </p>
        </div>
        <footer className="max-w-md bg-ink px-4 py-3 font-mono text-sm text-paper">
          Código abierto. No tenemos relación con GitHub.
        </footer>
      </div>
    </main>
  );
}
