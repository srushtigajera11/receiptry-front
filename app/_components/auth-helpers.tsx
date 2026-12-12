"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// The API runs on a free host that sleeps after 15 minutes idle; the first
// request then takes up to a minute. These helpers make that wait visible
// and start it as early as possible.

/** Pings the API once when a log-in or sign-up page opens, so it is awake by the time the form is sent. */
export function WarmApi() {
  useEffect(() => {
    fetch("/api/health", { cache: "no-store" }).catch(() => {});
  }, []);
  return null;
}

/** True once `pending` has lasted longer than `afterMs`. */
export function useSlowHint(pending: boolean, afterMs = 3500) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => setSlow(true), afterMs);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [pending, afterMs]);
  return pending && slow;
}

export function WakingNote({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
      Waking up the server. It sleeps when nobody has used it for a while, so this first request can take up to a
      minute.
    </p>
  );
}

/** One click: a private demo workspace with sample invoices, then straight to the dashboard. */
export function DemoButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slow = useSlowHint(pending);

  async function start() {
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/auth/demo", { method: "POST" });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.error?.message ?? "The demo couldn't start. Please try again.");
        setPending(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <button
        type="button"
        onClick={start}
        disabled={pending}
        className="btn-step min-h-11 rounded-xl border border-line-strong bg-card px-3 py-2 text-sm font-medium text-foreground hover:border-accent hover:text-accent disabled:opacity-60"
      >
        {pending ? "Setting up your demo…" : "Open a demo workspace"}
      </button>
      <p className="text-xs text-muted">Sample invoices in a private workspace of your own, deleted after 24 hours. No sign-up.</p>
      <WakingNote show={slow} />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
