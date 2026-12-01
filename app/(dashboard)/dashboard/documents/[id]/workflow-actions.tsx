"use client";

// Exception handling on the review screen: raise a problem with the
// supplier, resolve it (revised invoice, credit note, accept, withdraw),
// approve with an exception, duplicates, and undoing mistakes (restore,
// reopen, delete). The API decides what's allowed (`actions`); these
// components only offer what it allows, and every action lands in the history.

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DocumentActions, DocumentDetail, DocumentListItem, Dispute, DisputeResolution } from "@/app/lib/documents";
import ConfirmDialog from "@/app/_components/confirm-dialog";
import { AlertIcon, CheckIcon, CopyIcon, LinkIcon, MailIcon, TrashIcon, UndoIcon } from "@/app/_components/icons";
import { formatDate, formatDateTime, formatMoney } from "@/app/lib/format";

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

type Result = { ok: true; body: unknown } | { ok: false; message: string };

/** POSTs (or DELETEs) to the API; on 401 goes to the login page. */
function useApi() {
  const router = useRouter();
  return async function call(path: string, options: { method?: string; body?: unknown } = {}): Promise<Result> {
    try {
      const response = await fetch(path, {
        method: options.method ?? "POST",
        headers: options.body ? { "Content-Type": "application/json" } : undefined,
        body: options.body ? JSON.stringify(options.body) : undefined,
      });
      if (response.status === 401) {
        router.push("/login");
        return { ok: false, message: "Please log in again." };
      }
      const body = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) return { ok: false, message: (body as { error?: { message?: string } })?.error?.message ?? "Something went wrong." };
      return { ok: true, body };
    } catch {
      return { ok: false, message: "Could not reach the server." };
    }
  };
}

// Ways to send the message from the reviewer's own account. These are plain
// links the user clicks: a mail app can only be opened from a click (not after
// waiting on the server), and most people use webmail, where mailto: opens
// nothing. Gmail and Outlook open a ready-filled compose window in a new tab.
type Email = { to: string | null; subject: string; message: string };

const encode = encodeURIComponent;

function mailtoLink({ to, subject, message }: Email) {
  return `mailto:${to ? encode(to) : ""}?subject=${encode(subject)}&body=${encode(message)}`;
}

function gmailLink({ to, subject, message }: Email) {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encode(to ?? "")}&su=${encode(subject)}&body=${encode(message)}`;
}

function outlookLink({ to, subject, message }: Email) {
  return `https://outlook.office.com/mail/deeplink/compose?to=${encode(to ?? "")}&subject=${encode(subject)}&body=${encode(message)}`;
}

/** Gmail · Outlook · email app · copy, for sending (or re-sending) a supplier query. */
function SendOptions({ email }: { email: Email }) {
  const [copied, setCopied] = useState(false);
  const link = `${buttonBase} border border-line bg-card text-foreground hover:bg-subtle`;
  return (
    <div className="flex flex-wrap gap-2">
      <a href={gmailLink(email)} target="_blank" rel="noopener noreferrer" className={link}>
        <MailIcon className="size-4" /> Gmail
      </a>
      <a href={outlookLink(email)} target="_blank" rel="noopener noreferrer" className={link}>
        <MailIcon className="size-4" /> Outlook
      </a>
      <a href={mailtoLink(email)} className={link} title="Your computer's default email app">
        <MailIcon className="size-4" /> Email app
      </a>
      <button
        type="button"
        className={link}
        onClick={async () =>
          setCopied(await copyText(`${email.to ? `To: ${email.to}\n` : ""}Subject: ${email.subject}\n\n${email.message}`))
        }
      >
        <CopyIcon className="size-4" /> {copied ? "Copied" : "Copy (for WhatsApp)"}
      </button>
    </div>
  );
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API refused (unfocused page, older browser, plain http on a
    // LAN address): fall back to a hidden textarea and the copy command
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  }
}

const buttonBase =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60";
const secondary = `${buttonBase} border border-line bg-card text-foreground hover:bg-subtle`;
const quiet = `${buttonBase} border border-line bg-card text-muted hover:bg-subtle hover:text-foreground`;

const fieldClass =
  "w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20";

function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-foreground">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function ErrorText({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="mt-2 text-sm text-rose-600 dark:text-rose-50">
      {message}
    </p>
  ) : null;
}

/** A required "why" box, used by approve-with-exception, accept, reopen. */
function ReasonField({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder: string }) {
  return (
    <Field label={label} hint={`${value.length}/500 · saved in the history`}>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={500}
        rows={3}
        placeholder={placeholder}
        className={fieldClass}
        autoFocus
      />
    </Field>
  );
}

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
    <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm dark:border-white/25 dark:bg-amber-400/15">
      <p className="font-medium text-amber-900 dark:text-amber-50">Is this a scanning mistake, or a mistake in the invoice?</p>
      <ul className="mt-2 space-y-1.5 text-amber-900/90 dark:text-amber-50/90">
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
        <button type="button" onClick={() => setDisputeOpen(true)} className={`${buttonBase} bg-amber-600 text-white hover:bg-amber-700`}>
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
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={11} className={`${fieldClass} font-mono text-[13px] leading-relaxed`} maxLength={5000} />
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
    <section role="status" className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm dark:border-white/30 dark:bg-orange-400/20">
      <div className="flex gap-3">
        <MailIcon className="mt-0.5 size-5 shrink-0 text-orange-600 dark:text-orange-50" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-orange-900 dark:text-orange-50">
            Waiting on {supplierName ?? "the supplier"} · {waitingDays === 0 ? "raised today" : `${waitingDays} ${waitingDays === 1 ? "day" : "days"}`}
          </p>
          <p className="mt-0.5 text-orange-800/90 dark:text-orange-50/85">
            Raised by {dispute.raisedBy.email} on {formatDateTime(dispute.raisedAt)}
            {dispute.supplierEmail && <> to {dispute.supplierEmail}</>}. Fields are locked until the supplier answers.
          </p>
          <div className="mt-3">
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-orange-800/80 dark:text-orange-50/80">
              Send the message{dispute.supplierEmail ? ` to ${dispute.supplierEmail}` : ""}
            </p>
            <SendOptions email={email} />
            <details className="mt-2">
              <summary className="cursor-pointer text-xs font-medium text-orange-800 dark:text-orange-50">Message: {dispute.subject}</summary>
              <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-card/70 p-3 font-sans text-[13px] text-foreground">{dispute.message}</pre>
            </details>
          </div>

          {canResolve && (
            <div className="mt-3 border-t border-orange-200/80 pt-3 dark:border-white/20">
              <p className="text-xs font-medium uppercase tracking-wider text-orange-800/80 dark:text-orange-50/80">Supplier answered?</p>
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
        <ul className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-line p-1">
          {items.map((item) => (
            <li key={item.id}>
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-md px-2.5 py-2 text-sm ${selected === item.id ? "bg-accent-soft" : "hover:bg-subtle"}`}
              >
                <input type="radio" name="correction" checked={selected === item.id} onChange={() => onSelect(item.id)} className="accent-[#7c5cff]" />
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
    <section className="rounded-2xl border border-line bg-card shadow-sm">
      <div className="border-b border-line px-4 py-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Raised with the supplier</h3>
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
              <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-subtle/60 p-3 font-sans text-[13px]">{d.message}</pre>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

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
      {error && <p role="alert" className="max-w-[220px] text-right text-[11px] leading-tight text-rose-600 dark:text-rose-50">{error}</p>}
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
      <button type="button" className={`${quiet} hover:text-rose-600`} onClick={() => setOpen(true)} title="Delete permanently">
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
          <AlertIcon className="mt-0.5 size-4 shrink-0 text-rose-600" />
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
