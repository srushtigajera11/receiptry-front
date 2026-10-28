"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmDialog from "../../../../_components/confirm-dialog";
import { ArchiveIcon } from "../../../../_components/icons";

// Archives the document (POST /api/documents/:id/archive). Nothing is deleted;
// the document leaves the active workflow and its history stays.
export default function ArchiveButton({ documentId, filename }: { documentId: string; filename: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function archive() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}/archive`, { method: "POST" });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(body?.error?.message ?? "Could not archive this document.");
        setOpen(false);
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Could not reach the server.");
      setOpen(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground"
      >
        <ArchiveIcon className="size-4" /> Archive
      </button>
      {error && (
        <p role="alert" className="max-w-[200px] text-right text-[11px] leading-tight text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={open}
        title="Archive this document?"
        confirmLabel="Archive"
        tone="danger"
        pending={pending}
        onConfirm={archive}
        onCancel={() => setOpen(false)}
      >
        <p>
          <span className="font-medium text-foreground">{filename}</span> will be moved to Archived and can no longer be
          edited or approved. Nothing is deleted — the file and its full history are kept.
        </p>
      </ConfirmDialog>
    </div>
  );
}
