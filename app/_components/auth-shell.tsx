import type { ReactNode } from "react";
import Logo from "./logo";
import { AuthBackdrop } from "./page-backdrop";

// Shared frame for the log-in and sign-up pages: logo top-left, one form
// in a bordered panel, and whatever links belong underneath it.
export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="relative isolate flex flex-1 flex-col">
      <AuthBackdrop />
      <header className="px-6 py-5">
        <Logo />
      </header>
      <div className="flex flex-1 justify-center px-4 pb-16 pt-4 sm:pt-12">
        <div className="w-full max-w-[400px]">
          <div className="rounded-xl border border-line bg-card p-6 shadow-sm sm:p-8">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1 text-sm text-muted">{subtitle}</p>
            {children}
          </div>
          <div className="mt-5 space-y-3 text-sm text-muted">{footer}</div>
        </div>
      </div>
    </main>
  );
}
