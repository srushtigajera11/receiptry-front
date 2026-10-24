"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { AlertIcon } from "./_components/icons";

// Shown when a page or the dashboard shell throws — most often because the
// API isn't reachable. Never displays the raw error to the user.
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center bg-canvas px-4 py-16">
      <div className="w-full max-w-sm rounded-xl border border-line bg-card p-6 text-center shadow-sm">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
          <AlertIcon className="size-6" />
        </span>
        <h1 className="mt-4 text-base font-semibold">Something went wrong</h1>
        <p className="mt-1 text-sm text-muted">
          We couldn&apos;t load this page. The server may be unavailable — please try again in a moment.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
