"use client";

// Waiting on the supplier: the open dispute, its four outcomes, and the
// history of past disputes.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DocumentListItem, Dispute, DisputeResolution } from "@/app/lib/documents";
import ConfirmDialog from "@/app/_components/confirm-dialog";
import { CheckIcon, LinkIcon, MailIcon, UndoIcon } from "@/app/_components/icons";
import { formatDate, formatDateTime, formatMoney } from "@/app/lib/format";
import { type Email, ErrorText, Field, ReasonField, SendOptions, fieldClass, quiet, secondary, useApi } from "./shared";

// ---------------------------------------------------------------------------
// Waiting on supplier: the open dispute and its four outcomes
// ---------------------------------------------------------------------------

const RESOLUTION_TEXT: Record<DisputeResolution, string> = {
  revised_invoice: "Replaced by the supplier's revised invoice",
  credit_note: "Adjusted by the supplier's credit note",
  accepted: "Accepted as printed",
  withdrawn: "Withdrawn",
};

export function DisputeBanner({
  documentId,
  dispute,
  supplierName,
  canResolve,
  waitingDays,
}: {
  documentId: string;
  dispute: Dispute;
  supplierName: string | null;
  canResolve: boolean;
  waitingDays: number;
}) {
  const [resolving, setResolving] = useState<DisputeResolution | null>(null);
  const email: Email = { to: dispute.supplierEmail, subject: dispute.subject, message: dispute.message };

  return (
    <section role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm">
      <div className="flex gap-3">
        <MailIcon className="mt-0.5 size-5 shrink-0 text-blue-600" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-blue-900">
            Waiting on {supplierName ?? "the supplier"} · {waitingDays === 0 ? "raised today" : `${waitingDays} ${waitingDays === 1 ? "day" : "days"}`}
          </p>
          <p className="mt-0.5 text-blue-800/90">
            Raised by {dispute.raisedBy.email} on {formatDateTime(dispute.raisedAt)}
            {dispute.supplierEmail && <> to {dispute.supplierEmail}</>}. Fields are locked until the supplier answers.
          </p>
          <div className="mt-3">
            <p className="mb-2 text-xs font-semibold text-blue-900">
              Send the message{dispute.supplierEmail ? ` to ${dispute.supplierEmail}` : ""}
            </p>
            <SendOptions email={email} />
            <details className="mt-2">
              <summary className="cursor-pointer text-xs font-medium text-blue-800">Message: {dispute.subject}</summary>
              <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-card/70 p-3 font-sans text-[13px] text-foreground">{dispute.message}</pre>
            </details>
          </div>

          {canResolve && (
            <div className="mt-3 border-t border-blue-200/80 pt-3">
              <p className="text-xs font-semibold text-blue-900">Supplier answered?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={secondary} onClick={() => setResolving("revised_invoice")}>
                  <LinkIcon className="size-4" /> Link revised invoice
                </button>
                <button type="button" className={secondary} onClick={() => setResolving("credit_note")}>
                  <LinkIcon className="size-4" /> Link credit note
                </button>
                <button type="button" className={secondary} onClick={() => setResolving("accepted")}>
                  <CheckIcon className="size-4" /> Accept as printed
                </button>
                <button type="button" className={quiet} onClick={() => setResolving("withdrawn")}>
                  <UndoIcon className="size-4" /> Withdraw
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {resolving && (
        <ResolveDialog documentId={documentId} resolution={resolving} supplierName={supplierName} onClose={() => setResolving(null)} />
      )}
    </section>
  );
}

const RESOLVE_COPY: Record<DisputeResolution, { title: string; confirm: string; explain: string }> = {
  revised_invoice: {
    title: "Link the supplier's revised invoice",
    confirm: "Link and close",
    explain:
      "The revised invoice replaces this one. This invoice is closed (archived, never exported) and the two are linked both ways. Review and approve the revised invoice as usual.",
  },
  credit_note: {
    title: "Link the supplier's credit note",
    confirm: "Link and approve",
    explain:
      "A credit note adjusts this invoice, so both stay on the books. This invoice is approved as printed, noting the credit note, and the two are linked. Review and approve the credit note as usual.",
  },
  accepted: {
    title: "Accept the invoice as printed",
    confirm: "Approve as printed",
    explain: "The supplier explained or confirmed the invoice. It's approved as printed, with your reason in its history and the export.",
  },
  withdrawn: {
    title: "Withdraw the query",
    confirm: "Withdraw",
    explain: "Use this if it was raised by mistake. The invoice goes back to review; the query stays in the history.",
  },
};

function ResolveDialog({
  documentId,
  resolution,
  supplierName,
  onClose,
}: {
  documentId: string;
  resolution: DisputeResolution;
  supplierName: string | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const call = useApi();
  const [note, setNote] = useState("");
  const [correctionId, setCorrectionId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const needsCorrection = resolution === "revised_invoice" || resolution === "credit_note";
  const copy = RESOLVE_COPY[resolution];

  async function resolve() {
    setPending(true);
    setError(null);
    const result = await call(`/api/documents/${documentId}/disputes/resolve`, {
      body: { resolution, note: note.trim() || null, ...(needsCorrection ? { correctionDocumentId: correctionId } : {}) },
    });
    setPending(false);
    if (!result.ok) return setError(result.message);
    onClose();
    router.refresh();
  }

  return (
    <ConfirmDialog
      open
      wide={needsCorrection}
      title={copy.title}
      confirmLabel={copy.confirm}
      tone={resolution === "withdrawn" ? "danger" : "accent"}
      pending={pending}
      confirmDisabled={(needsCorrection && !correctionId) || (resolution === "accepted" && note.trim().length < 5)}
      onConfirm={resolve}
      onCancel={onClose}
    >
      <div className="space-y-3">
        <p>{copy.explain}</p>
        {needsCorrection && (
          <CorrectionPicker documentId={documentId} supplierName={supplierName} selected={correctionId} onSelect={setCorrectionId} />
        )}
        {resolution === "accepted" ? (
          <ReasonField value={note} onChange={setNote} label="Why are you accepting it?" placeholder="e.g. Supplier explained the extra ₹250 is a delivery charge printed on page 2." />
        ) : (
          <Field label="Note (optional)" hint="Saved in the history">
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className={fieldClass} />
          </Field>
        )}
        <ErrorText message={error} />
      </div>
    </ConfirmDialog>
  );
}

/** Choose the supplier's document among recent uploads (same supplier first). */
function CorrectionPicker({
  documentId,
  supplierName,
  selected,
  onSelect,
}: {
  documentId: string;
  supplierName: string | null;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [items, setItems] = useState<DocumentListItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Recent documents, the same supplier's first (the dialog mounts this when opened)
  useEffect(() => {
    let cancelled = false;
    fetch("/api/documents?limit=50")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error())))
      .then((body: { data: DocumentListItem[] }) => {
        if (cancelled) return;
        const same = (name: string | null | undefined) => !!name && !!supplierName && name.toLowerCase().trim() === supplierName.toLowerCase().trim();
        const usable = body.data.filter((d) => d.id !== documentId && d.status !== "archived" && d.status !== "disputed");
        usable.sort((a, b) => Number(same(b.expense?.supplierName)) - Number(same(a.expense?.supplierName)));
        setItems(usable);
      })
      .catch(() => !cancelled && setLoadError("Couldn't load your documents."));
    return () => {
      cancelled = true;
    };
  }, [documentId, supplierName]);

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-foreground">The supplier&apos;s document</legend>
      <p className="mb-2 text-xs text-muted">
        Upload it on the{" "}
        <Link href="/dashboard" className="font-medium text-accent hover:underline">
          Documents
        </Link>{" "}
        page first; it then appears here.
      </p>
      {loadError && <ErrorText message={loadError} />}
      {!items && !loadError && <p className="text-xs text-muted">Loading…</p>}
      {items && items.length === 0 && <p className="text-xs text-muted">No other documents yet.</p>}
      {items && items.length > 0 && (
        <ul className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-line p-1">
          {items.map((item) => (
            <li key={item.id}>
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm ${selected === item.id ? "bg-accent-soft" : "hover:bg-subtle"}`}
              >
                <input type="radio" name="correction" checked={selected === item.id} onChange={() => onSelect(item.id)} className="accent-[#c2410c]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-foreground">{item.originalFilename}</span>
                  <span className="block truncate text-xs text-muted">
                    {[
                      item.expense?.supplierName,
                      item.expense?.issueDate ? formatDate(item.expense.issueDate) : null,
                      item.expense?.totalMinor != null ? formatMoney(item.expense.totalMinor, item.expense.currencyCode) : null,
                      `uploaded ${formatDate(item.createdAt)}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

/** Past disputes (resolved), with how each ended. */
export function DisputeHistory({ disputes }: { disputes: Dispute[] }) {
  const resolved = disputes.filter((d) => d.resolution);
  if (resolved.length === 0) return null;
  return (
    <section className="rounded-xl border border-line bg-card shadow-sm">
      <div className="border-b border-line px-4 py-2.5">
        <h3 className="text-sm font-semibold text-foreground">Raised with the supplier</h3>
      </div>
      <ul className="divide-y divide-line">
        {resolved.map((d) => (
          <li key={d.id} className="space-y-1 p-4 text-sm">
            <p className="font-medium">{RESOLUTION_TEXT[d.resolution!]}</p>
            <p className="text-xs text-muted">
              Raised {formatDate(d.raisedAt)} by {d.raisedBy.email}
              {d.resolvedAt && <> · closed {formatDate(d.resolvedAt)}{d.resolvedBy ? ` by ${d.resolvedBy.email}` : ""}</>}
            </p>
            {d.correctionDocument && (
              <p className="text-xs">
                <Link href={`/dashboard/documents/${d.correctionDocument.id}`} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                  <LinkIcon className="size-3.5" /> {d.correctionDocument.originalFilename}
                </Link>
              </p>
            )}
            {d.resolutionNote && <p className="text-xs text-muted">“{d.resolutionNote}”</p>}
            <details>
              <summary className="cursor-pointer text-xs text-muted">Message: {d.subject}</summary>
              <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-subtle/60 p-3 font-sans text-[13px]">{d.message}</pre>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
