"use client";

// Likely duplicates: archive this one as a duplicate, or mark it as not one.

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DocumentDetail } from "@/app/lib/documents";
import ConfirmDialog from "@/app/_components/confirm-dialog";
import { ErrorText, fieldClass, quiet, secondary, useApi } from "./shared";

// ---------------------------------------------------------------------------
// Duplicates
// ---------------------------------------------------------------------------

export function DuplicateActions({
  documentId,
  duplicates,
  canArchive,
}: {
  documentId: string;
  duplicates: DocumentDetail["duplicates"];
  canArchive: boolean;
}) {
  const router = useRouter();
  const call = useApi();
  const [archiveOf, setArchiveOf] = useState<string>(duplicates[0]?.id ?? "");
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(path: string, body: unknown, done?: () => void) {
    setPending(true);
    setError(null);
    const result = await call(path, { body });
    setPending(false);
    if (!result.ok) return setError(result.message);
    done?.();
    router.refresh();
  }

  const original = duplicates.find((d) => d.id === archiveOf);

  return (
    <div className="mt-3 border-t border-line pt-3">
      <div className="flex flex-wrap gap-2">
        {canArchive && (
          <button type="button" className={secondary} disabled={pending} onClick={() => setArchiveOpen(true)}>
            Archive this one as a duplicate
          </button>
        )}
        <button
          type="button"
          className={quiet}
          disabled={pending}
          onClick={() => run(`/api/documents/${documentId}/duplicates/dismiss`, { documentIds: duplicates.map((d) => d.id) })}
        >
          Not a duplicate
        </button>
      </div>
      <ErrorText message={error} />
      <ConfirmDialog
        open={archiveOpen}
        title="Archive as a duplicate?"
        confirmLabel="Archive"
        tone="danger"
        pending={pending}
        onConfirm={() => run(`/api/documents/${documentId}/archive`, { reason: "duplicate", duplicateOfDocumentId: archiveOf }, () => setArchiveOpen(false))}
        onCancel={() => setArchiveOpen(false)}
      >
        {duplicates.length > 1 && (
          <label className="mb-3 block">
            <span className="mb-1 block text-sm font-medium text-foreground">Duplicate of</span>
            <select value={archiveOf} onChange={(e) => setArchiveOf(e.target.value)} className={fieldClass}>
              {duplicates.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.originalFilename}
                </option>
              ))}
            </select>
          </label>
        )}
        <p>
          This document is archived as a duplicate of <span className="font-medium text-foreground">{original?.originalFilename}</span>, so it
          isn&apos;t paid or exported twice. Nothing is deleted, and you can restore it.
        </p>
      </ConfirmDialog>
    </div>
  );
}
