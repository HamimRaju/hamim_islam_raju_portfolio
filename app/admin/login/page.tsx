import LoginForm from "./login-form";

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-emerald-400/20 bg-slate-950/80 p-7 shadow-2xl shadow-black/30 sm:p-9">
        <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.25em] text-emerald-400">
          Portfolio Admin
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-white">
          Sign in
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Use the administrator account configured for this portfolio.
        </p>
        <LoginForm />
      </section>
    </main>
  );
}
