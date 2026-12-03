"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// "Retry" for failed documents, "Process" for uploaded ones whose job never got
// queued. Calls POST /api/documents/:id/process (idempotent on the server).
export default function ProcessButton({ documentId, label }: { documentId: string; label: "Retry" | "Process" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/documents/${documentId}/process`, { method: "POST" });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(body?.error?.message ?? "Could not start processing.");
        return;
      }
      router.refresh(); // the row now shows "Processing"
    } catch {
      setError("Could not reach the server.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="whitespace-nowrap rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-60"
      >
        {pending ? "Starting…" : label}
      </button>
      {error && (
        <p role="alert" className="max-w-[160px] text-right text-[11px] leading-tight text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
