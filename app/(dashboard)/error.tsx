"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import Link from "next/link";
import { AlertIcon } from "../_components/icons";

// Errors inside the signed-in area (list or detail page). Unlike app/error.tsx
// this one renders inside the dashboard layout, so the sidebar and header stay.
export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center rounded-xl border border-line bg-card px-6 py-12 text-center shadow-sm">
      <span className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
        <AlertIcon className="size-6" />
      </span>
      <h2 className="mt-4 text-base font-semibold">Couldn&apos;t load this page</h2>
      <p className="mt-1 text-sm text-muted">The server may be unavailable. Please try again in a moment.</p>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
        >
          Try again
        </button>
        <Link href="/dashboard" className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-subtle">
          All documents
        </Link>
      </div>
    </div>
  );
}
