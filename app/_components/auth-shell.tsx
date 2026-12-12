import type { ReactNode } from "react";
import Logo from "./logo";
import ReviewPreview from "./review-preview";
import { WarmApi } from "./auth-helpers";

// Shared frame for the log-in and sign-up pages. Two halves on large screens:
// the form on the sand canvas, and a dark panel showing where the visitor is
// going (the review screen, live, plus a line or the steps of a first
// invoice). Small screens get the form alone. The page enters once on load.

export type AuthPanel = {
  heading: string;
  text?: string;
  steps?: string[];
};

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
  panel,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
  panel: AuthPanel;
}) {
  return (
    <main className="grid min-h-screen flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <WarmApi />

      {/* The form */}
      <section className="flex flex-col bg-canvas px-6 py-6 sm:px-10">
        <header>
          <Logo />
        </header>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="auth-enter w-full max-w-[400px]">
            <h1 className="text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{subtitle}</p>
            {children}
            <div className="mt-8 space-y-4 border-t border-line pt-6 text-sm text-muted">{footer}</div>
          </div>
        </div>
      </section>

      {/* Where they're going */}
      <aside className="relative hidden overflow-hidden bg-stone-900 px-12 py-12 text-stone-100 lg:flex lg:flex-col lg:justify-center xl:px-16">
        <div className="auth-enter-late mx-auto w-full max-w-[620px]">
          <h2 className="max-w-[30ch] text-[26px] font-semibold leading-snug tracking-tight text-white">{panel.heading}</h2>
          {panel.text && <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-stone-300">{panel.text}</p>}
          {panel.steps && (
            <ol className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-stone-300">
              {panel.steps.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 leading-snug">{step}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-9">
            <ReviewPreview />
          </div>
        </div>
      </aside>
    </main>
  );
}
