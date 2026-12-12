"use client";

// Undoing mistakes: restore an archived document, reopen an approved one,
// delete one that was never approved.

import { useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmDialog from "@/app/_components/confirm-dialog";
import { AlertIcon, TrashIcon, UndoIcon } from "@/app/_components/icons";
import { ErrorText, ReasonField, quiet, secondary, useApi } from "./shared";

// ---------------------------------------------------------------------------
// Undoing mistakes: restore, reopen, delete
// ---------------------------------------------------------------------------

export function RestoreButton({ documentId }: { documentId: string }) {
  const router = useRouter();
  const call = useApi();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className={secondary}
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          const result = await call(`/api/documents/${documentId}/restore`);
          setPending(false);
          if (!result.ok) return setError(result.message);
          router.refresh();
        }}
      >
        <UndoIcon className="size-4" /> {pending ? "Restoring…" : "Restore"}
      </button>
      {error && <p role="alert" className="max-w-[220px] text-right text-[11px] leading-tight text-red-600">{error}</p>}
    </div>
  );
}

export function ReopenButton({ documentId }: { documentId: string }) {
  const router = useRouter();
  const call = useApi();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button type="button" className={quiet} onClick={() => setOpen(true)}>
        <UndoIcon className="size-4" /> Reopen
      </button>
      <ConfirmDialog
        open={open}
        title="Reopen this approved invoice?"
        confirmLabel="Reopen for editing"
        tone="danger"
        pending={pending}
        confirmDisabled={reason.trim().length < 5}
        onConfirm={async () => {
          setPending(true);
          setError(null);
          const result = await call(`/api/documents/${documentId}/reopen`, { body: { reason } });
          setPending(false);
          if (!result.ok) return setError(result.message);
          setOpen(false);
          router.refresh();
        }}
        onCancel={() => setOpen(false)}
      >
        <div className="space-y-3">
          <p>
            It goes back to review and can be edited and approved again. The original approval stays in the history. If it was already
            exported, tell whoever uses that export.
          </p>
          <ReasonField value={reason} onChange={setReason} label="Why reopen it?" placeholder="e.g. Approved with the wrong date by mistake." />
          <ErrorText message={error} />
        </div>
      </ConfirmDialog>
    </>
  );
}

export function DeleteButton({ documentId, filename }: { documentId: string; filename: string }) {
  const router = useRouter();
  const call = useApi();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button type="button" className={`${quiet} hover:text-red-600`} onClick={() => setOpen(true)} title="Delete permanently">
        <TrashIcon className="size-4" /> Delete
      </button>
      <ConfirmDialog
        open={open}
        title="Delete permanently?"
        confirmLabel="Delete forever"
        tone="danger"
        pending={pending}
        onConfirm={async () => {
          setPending(true);
          setError(null);
          const result = await call(`/api/documents/${documentId}`, { method: "DELETE" });
          setPending(false);
          if (!result.ok) return setError(result.message);
          setOpen(false);
          router.push("/dashboard");
          router.refresh();
        }}
        onCancel={() => setOpen(false)}
      >
        <div className="flex gap-2.5">
          <AlertIcon className="mt-0.5 size-4 shrink-0 text-red-600" />
          <p>
            <span className="font-medium text-foreground">{filename}</span>, its extracted data and its history are removed for good. This
            can&apos;t be undone. Use this for wrong or test uploads; to keep a record, archive instead.
          </p>
        </div>
        <ErrorText message={error} />
      </ConfirmDialog>
    </>
  );
}
