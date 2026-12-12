"use client";

// "This invoice has a problem": fix it, raise it with the supplier, or
// approve it with an exception and a reason.

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DocumentActions, DocumentDetail } from "@/app/lib/documents";
import ConfirmDialog from "@/app/_components/confirm-dialog";
import { CheckIcon, MailIcon } from "@/app/_components/icons";
import { ErrorText, Field, ReasonField, buttonBase, fieldClass, secondary, useApi } from "./shared";

// ---------------------------------------------------------------------------
// "This invoice has a problem": fix, raise with the supplier, or accept
// ---------------------------------------------------------------------------

export function ProblemPanel({
  documentId,
  actions,
  draft,
}: {
  documentId: string;
  actions: DocumentActions;
  draft: DocumentDetail["disputeDraft"];
}) {
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [exceptionOpen, setExceptionOpen] = useState(false);
  if (!actions.raiseDispute) return null;

  const dialogs = (
    <>
      {draft && <DisputeDialog open={disputeOpen} onClose={() => setDisputeOpen(false)} documentId={documentId} draft={draft} />}
      <ExceptionDialog open={exceptionOpen} onClose={() => setExceptionOpen(false)} documentId={documentId} />
    </>
  );

  // No supplier-side problem found: a quiet way in, for problems the checks can't see
  if (!actions.suggestDispute && !actions.approveWithException) {
    return (
      // A <div>, not a <p>: the dialogs inside contain block elements
      <div className="text-xs text-muted">
        Something wrong with the invoice itself (wrong items, price, quantity)?{" "}
        <button type="button" onClick={() => setDisputeOpen(true)} className="font-medium text-accent hover:underline">
          Raise it with the supplier
        </button>
        {dialogs}
      </div>
    );
  }

  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm">
      <p className="font-medium text-amber-900">Is this a scanning mistake, or a mistake in the invoice?</p>
      <ul className="mt-2 space-y-1.5 text-amber-900/90">
        <li>
          <span className="font-medium">Scanning mistake:</span> correct the field below (use the highlight to compare with the page).
        </li>
        <li>
          <span className="font-medium">The supplier&apos;s mistake:</span> don&apos;t edit their invoice. Ask them for a revised invoice or a credit note.
        </li>
        {actions.approveWithException && (
          <li>
            <span className="font-medium">Paying it as printed anyway:</span> approve with an exception and say why.
          </li>
        )}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setDisputeOpen(true)} className={`${buttonBase} bg-accent text-accent-foreground hover:bg-accent-hover`}>
          <MailIcon className="size-4" /> Raise with supplier
        </button>
        {actions.approveWithException && (
          <button type="button" onClick={() => setExceptionOpen(true)} className={secondary}>
            <CheckIcon className="size-4" /> Approve with exception
          </button>
        )}
      </div>
      {dialogs}
    </section>
  );
}

function DisputeDialog({
  open,
  onClose,
  documentId,
  draft,
}: {
  open: boolean;
  onClose: () => void;
  documentId: string;
  draft: NonNullable<DocumentDetail["disputeDraft"]>;
}) {
  const router = useRouter();
  const call = useApi();
  const [email, setEmail] = useState(draft.supplierEmail ?? "");
  const [subject, setSubject] = useState(draft.subject);
  const [message, setMessage] = useState(draft.message);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function raise() {
    setPending(true);
    setError(null);
    const result = await call(`/api/documents/${documentId}/disputes`, {
      body: { subject, message, supplierEmail: email.trim() || null },
    });
    setPending(false);
    if (!result.ok) return setError(result.message);
    onClose();
    // The page re-renders with the "Waiting on supplier" banner, which has the send buttons
    router.refresh();
  }

  return (
    <ConfirmDialog
      open={open}
      wide
      title="Raise with the supplier"
      confirmLabel="Raise with supplier"
      pending={pending}
      confirmDisabled={!subject.trim() || !message.trim()}
      onConfirm={raise}
      onCancel={onClose}
    >
      <div className="space-y-3">
        <p>
          The invoice moves to <strong className="text-foreground">Waiting on supplier</strong> and this message is saved in its history. Next you
          send it from your own account: Gmail, Outlook, your email app, or copy it into WhatsApp.
        </p>
        <Field label="Supplier email" hint={draft.supplierEmail ? "Remembered from an earlier query to this supplier." : "Optional: remembered for next time."}>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="accounts@supplier.com" className={fieldClass} maxLength={320} />
        </Field>
        <Field label="Subject">
          <input value={subject} onChange={(e) => setSubject(e.target.value)} className={fieldClass} maxLength={255} />
        </Field>
        <Field label="Message">
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={11} className={`${fieldClass} leading-relaxed`} maxLength={5000} />
        </Field>
        <ErrorText message={error} />
      </div>
    </ConfirmDialog>
  );
}

function ExceptionDialog({ open, onClose, documentId }: { open: boolean; onClose: () => void; documentId: string }) {
  const router = useRouter();
  const call = useApi();
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function approve() {
    setPending(true);
    setError(null);
    const result = await call(`/api/documents/${documentId}/approve`, { body: { exceptionReason: reason } });
    setPending(false);
    if (!result.ok) return setError(result.message);
    onClose();
    router.refresh();
  }

  return (
    <ConfirmDialog
      open={open}
      title="Approve with an exception"
      confirmLabel="Approve as printed"
      pending={pending}
      confirmDisabled={reason.trim().length < 5}
      onConfirm={approve}
      onCancel={onClose}
    >
      <div className="space-y-3">
        <p>
          The invoice is approved <strong className="text-foreground">exactly as printed</strong>, with the error. Your reason is shown on the invoice,
          kept in its history and included in the export.
        </p>
        <ReasonField value={reason} onChange={setReason} label="Why are you approving it?" placeholder="e.g. Supplier confirmed by phone the total is correct; the subtotal line is a typo." />
        <ErrorText message={error} />
      </div>
    </ConfirmDialog>
  );
}
