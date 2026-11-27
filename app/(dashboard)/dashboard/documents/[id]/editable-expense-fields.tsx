"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { SupplierMemory, ValidationIssue } from "@/app/lib/documents";
import ConfirmDialog from "@/app/_components/confirm-dialog";
import { CheckIcon } from "@/app/_components/icons";
import { LocateButton, fieldInputId, useHighlight } from "./source-highlight";

type EditableExpense = {
  supplierName: string | null;
  supplierTaxId: string | null;
  documentNumber: string | null;
  issueDate: string | null;
  currencyCode: string | null;
  subtotalMinor: number | null;
  taxMinor: number | null;
  totalMinor: number | null;
  confidenceByField: Record<string, number> | null;
  reviewStatus: string;
  updatedAt: string;
};

type Props = {
  documentId: string;
  expense: EditableExpense;
  issues: ValidationIssue[];
  memory?: SupplierMemory | null;
  /** The error may be the supplier's: the options above (raise / approve with exception) apply */
  exceptionAvailable?: boolean;
};

type FormValues = {
  supplierName: string;
  supplierTaxId: string;
  documentNumber: string;
  issueDate: string;
  currencyCode: string;
  subtotal: string;
  tax: string;
  total: string;
};

const textFields = [
  { key: "supplierName", label: "Supplier name", type: "text", maxLength: 255 },
  { key: "supplierTaxId", label: "GSTIN / tax ID", type: "text", maxLength: 50 },
  { key: "documentNumber", label: "Document number", type: "text", maxLength: 100 },
  { key: "issueDate", label: "Issue date", type: "date", maxLength: undefined },
  { key: "currencyCode", label: "Currency code", type: "text", maxLength: 3 },
] as const;

const amountFields = [
  { key: "subtotal", label: "Subtotal", issueKey: "subtotalMinor" },
  { key: "tax", label: "Tax", issueKey: "taxMinor" },
  { key: "total", label: "Total", issueKey: "totalMinor" },
] as const;

// Minor units per major unit for a currency (INR/USD → 2, JPY → 0).
function getCurrencyDigits(currency: string): number {
  try {
    return (
      new Intl.NumberFormat("en", { style: "currency", currency: currency || "USD" }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}

function minorToMajor(value: number | null, currency: string): string {
  if (value === null) return "";
  const digits = getCurrencyDigits(currency);
  return (value / 10 ** digits).toFixed(digits);
}

// "1590.5" → 159050 for a 2-digit currency. Parses the digits as text so
// there's no floating-point rounding (1.005 * 100 = 100.49999… in JS).
function majorToMinor(value: string, digits: number): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;

  const match = /^(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) throw new Error("Amounts must be plain non-negative numbers, like 1590.00.");

  const [, whole = "0", fraction = ""] = match;
  if (fraction.length > digits) {
    throw new Error(digits === 0 ? "This currency has no decimal places." : `Use at most ${digits} decimal places.`);
  }

  const minor = Number(whole + fraction.padEnd(digits, "0"));
  if (!Number.isSafeInteger(minor)) throw new Error("That amount is too large.");
  return minor;
}

function initialValues(expense: EditableExpense): FormValues {
  const currency = expense.currencyCode ?? "";
  return {
    supplierName: expense.supplierName ?? "",
    supplierTaxId: expense.supplierTaxId ?? "",
    documentNumber: expense.documentNumber ?? "",
    issueDate: expense.issueDate ? expense.issueDate.slice(0, 10) : "",
    currencyCode: currency,
    subtotal: minorToMajor(expense.subtotalMinor, currency),
    tax: minorToMajor(expense.taxMinor, currency),
    total: minorToMajor(expense.totalMinor, currency),
  };
}

const inputClass =
  "w-full rounded-lg border bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted";

const MEMORY_FIELD_LABELS: Record<string, string> = {
  supplierName: "supplier name",
  supplierTaxId: "GSTIN",
  currencyCode: "currency",
};

export default function EditableExpenseFields({ documentId, expense, issues, memory, exceptionAvailable = false }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { active, setActive } = useHighlight();
  const activeRing = (field: string) => (active === field ? "ring-2 ring-[#7c5cff]/60" : "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [initial, setInitial] = useState<FormValues>(() => initialValues(expense));
  const [values, setValues] = useState<FormValues>(initial);

  // When the server sends a newer record (after a save + refresh), reset the
  // form to the values it actually stored (trimmed, upper-cased…). Done during
  // render rather than with a remounting `key`, so "Draft saved." survives.
  const [syncedAt, setSyncedAt] = useState(expense.updatedAt);
  if (expense.updatedAt !== syncedAt) {
    const next = initialValues(expense);
    setSyncedAt(expense.updatedAt);
    setInitial(next);
    setValues(next);
  }

  const canEdit = expense.reviewStatus === "needs_review";
  const isDirty = (Object.keys(values) as (keyof FormValues)[]).some((key) => values[key] !== initial[key]);

  // Approval (Day 8): only for the saved values, and only without blocking errors.
  // The server re-validates anyway (422 EXPENSE_VALIDATION_FAILED).
  const [approveOpen, setApproveOpen] = useState(false);
  const [approving, setApproving] = useState(false);
  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;
  const canApprove = canEdit && !isDirty && !isPending && !approving && errorCount === 0;
  const approveHint = isDirty
    ? "Save or discard your changes before approving."
    : errorCount > 0
      ? `Fix ${errorCount} ${errorCount === 1 ? "error" : "errors"} before approving${exceptionAvailable ? ", or use the options above if the invoice itself is wrong" : ""}.`
      : null;

  async function approve() {
    setApproving(true);
    setError("");
    try {
      const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}/approve`, { method: "POST" });
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(body?.error?.message ?? "Could not approve this expense.");
        setApproveOpen(false);
        router.refresh(); // show the server's current issues/state
        return;
      }
      setApproveOpen(false);
      router.refresh(); // page re-renders with the approved banner and a locked form
    } catch {
      setError("Could not reach the server.");
      setApproveOpen(false);
    } finally {
      setApproving(false);
    }
  }

  function updateValue(key: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setError("");
    setSuccess("");
  }

  function issuesFor(field: string) {
    return issues.filter((issue) => issue.field === field);
  }

  function fieldBorder(field: string) {
    const fieldIssues = issuesFor(field);
    if (fieldIssues.some((i) => i.severity === "error")) return "border-rose-400 dark:border-rose-200";
    if (fieldIssues.length > 0) return "border-amber-400 dark:border-amber-200";
    return "border-line";
  }

  function renderIssueMessages(field: string) {
    const matching = issuesFor(field);
    if (matching.length === 0) return null;
    return (
      <ul className="mt-1 space-y-0.5">
        {matching.map((issue) => (
          <li
            key={issue.code}
            className={`text-xs ${issue.severity === "error" ? "text-rose-600 dark:text-rose-50" : "text-amber-700 dark:text-amber-50"}`}
          >
            {issue.message}
          </li>
        ))}
      </ul>
    );
  }

  // Field filled from the supplier's approved history: say so, and show what the page said
  function memoryNote(field: string) {
    const fill = memory?.filled[field];
    if (!fill) return null;
    return (
      <p className="mt-1 text-xs text-violet-700 dark:text-violet-100">
        <span className="mb-0.5 block w-fit whitespace-nowrap rounded bg-violet-100 px-1 py-px text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:bg-violet-400/30 dark:text-violet-50">
          From history
        </span>
        {fill.reason}. {fill.read ? <>The page read “{fill.read}”.</> : <>Not found on the page.</>}
      </p>
    );
  }

  function confidenceBadge(field: string) {
    const score = expense.confidenceByField?.[field];
    if (typeof score !== "number" || score <= 0 || score >= 0.8) return null;
    return (
      <span className="ml-1.5 rounded bg-amber-50 px-1 py-px text-[10px] font-medium text-amber-700 dark:bg-amber-400/25 dark:text-amber-50">
        {Math.round(score * 100)}% sure
      </span>
    );
  }

  function saveDraft() {
    setError("");
    setSuccess("");

    const currency = values.currencyCode.trim().toUpperCase();
    const digits = getCurrencyDigits(currency);

    let body: Record<string, unknown>;
    try {
      body = {
        supplierName: values.supplierName.trim() || null,
        supplierTaxId: values.supplierTaxId.replace(/\s+/g, "").toUpperCase() || null,
        documentNumber: values.documentNumber.trim() || null,
        issueDate: values.issueDate || null,
        currencyCode: currency || null,
        subtotalMinor: majorToMinor(values.subtotal, digits),
        taxMinor: majorToMinor(values.tax, digits),
        totalMinor: majorToMinor(values.total, digits),
      };
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please check the amounts.");
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}/record`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        const result = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(result?.error?.message ?? "Unable to save the expense.");
        }

        setSuccess("Draft saved.");
        // Re-render the page: checks and fields reload from the server
        router.refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Unable to save the draft.");
      }
    });
  }

  return (
    <section className="rounded-2xl border border-line bg-card shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Extracted fields</h3>
        {canEdit && isDirty && !isPending && (
          <span className="text-xs font-medium text-amber-700 dark:text-amber-50">Unsaved changes</span>
        )}
      </div>

      <form
        className="p-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (canEdit && isDirty && !isPending) saveDraft();
        }}
      >
        {memory && (
          <div className="mb-4 flex gap-3 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-sm dark:border-white/20 dark:bg-violet-400/20">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="mt-0.5 size-5 shrink-0 text-violet-600 dark:text-violet-100" aria-hidden="true">
              <path d="M10 3.5a4.5 4.5 0 0 0-2.6 8.2V14h5.2v-2.3A4.5 4.5 0 0 0 10 3.5Z" strokeLinejoin="round" />
              <path d="M8 16.5h4" strokeLinecap="round" />
            </svg>
            <div className="min-w-0">
              <p className="font-medium text-violet-900 dark:text-violet-50">
                Recognised supplier: {memory.supplier}
              </p>
              <p className="mt-0.5 text-xs text-violet-800/80 dark:text-violet-50/80">
                Matched by {memory.matchedBy === "gstin" ? "GSTIN" : "name"} with {memory.invoiceCount} approved{" "}
                {memory.invoiceCount === 1 ? "invoice" : "invoices"}.{" "}
                {Object.keys(memory.filled).length > 0
                  ? `Filled from history: ${Object.keys(memory.filled).map((f) => MEMORY_FIELD_LABELS[f] ?? f).join(", ")}.`
                  : "Everything read matched its history."}
              </p>
            </div>
          </div>
        )}

        <p className="mb-4 text-sm text-muted">
          {canEdit
            ? "Check the extracted values against the document and correct any mistakes."
            : expense.reviewStatus === "disputed"
              ? <>Locked while <strong className="text-foreground">waiting on the supplier</strong>: their invoice is kept exactly as received.</>
              : <>This expense can no longer be edited because it is <strong className="text-foreground">{expense.reviewStatus.replace("_", " ")}</strong>.</>}
        </p>

        <fieldset disabled={!canEdit || isPending} className="grid gap-4 sm:grid-cols-2">
          {textFields.map((field) => (
            <label key={field.key} className="block">
              <span className="mb-1 flex items-center text-sm font-medium">
                {field.label}
                <LocateButton field={field.key} label={field.label} />
                {confidenceBadge(field.key)}
              </span>
              <input
                id={fieldInputId(field.key)}
                onFocus={() => setActive(field.key)}
                type={field.type}
                value={values[field.key]}
                onChange={(event) => updateValue(field.key, event.target.value)}
                maxLength={field.maxLength}
                autoCapitalize={field.key === "currencyCode" || field.key === "supplierTaxId" ? "characters" : undefined}
                aria-invalid={issuesFor(field.key).some((i) => i.severity === "error") || undefined}
                className={`${inputClass} ${fieldBorder(field.key)} ${activeRing(field.key)} ${field.key === "currencyCode" || field.key === "supplierTaxId" ? "uppercase" : ""}`}
              />
              {renderIssueMessages(field.key)}
              {memoryNote(field.key)}
            </label>
          ))}

          {amountFields.map(({ key, label, issueKey }) => (
            <label key={key} className="block">
              <span className="mb-1 flex items-center text-sm font-medium">
                {label}
                <span className="ml-1 font-normal text-muted">({values.currencyCode.toUpperCase() || "currency"})</span>
                <LocateButton field={issueKey} label={label} />
                {confidenceBadge(issueKey)}
              </span>
              <input
                id={fieldInputId(issueKey)}
                onFocus={() => setActive(issueKey)}
                type="text"
                inputMode="decimal"
                value={values[key]}
                onChange={(event) => updateValue(key, event.target.value)}
                placeholder="0.00"
                aria-invalid={issuesFor(issueKey).some((i) => i.severity === "error") || undefined}
                className={`${inputClass} ${fieldBorder(issueKey)} ${activeRing(issueKey)} text-right tabular-nums`}
              />
              {renderIssueMessages(issueKey)}
            </label>
          ))}
        </fieldset>

        {error && (
          <p role="alert" className="mt-4 text-sm text-rose-600 dark:text-rose-50">
            {error}
          </p>
        )}

        {canEdit && (
          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            {success && !isDirty && (
              <p role="status" className="text-sm text-emerald-700 dark:text-emerald-50">
                {success}
              </p>
            )}
            {!success && approveHint && (
              <p className="mr-auto text-xs text-muted">{approveHint}</p>
            )}
            {isDirty && (
              <button
                type="button"
                onClick={() => {
                  setValues(initial);
                  setError("");
                }}
                disabled={isPending}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-foreground disabled:opacity-50"
              >
                Discard
              </button>
            )}
            <button
              type="submit"
              disabled={!isDirty || isPending}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted disabled:hover:opacity-100"
            >
              {isPending ? "Saving…" : "Save draft"}
            </button>
            <button
              type="button"
              onClick={() => setApproveOpen(true)}
              disabled={!canApprove}
              title={approveHint ?? "Approve this expense"}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted disabled:hover:opacity-100"
            >
              <CheckIcon className="size-4" /> Approve
            </button>
          </div>
        )}
      </form>

      <ConfirmDialog
        open={approveOpen}
        title="Approve this expense?"
        confirmLabel="Approve"
        pending={approving}
        onConfirm={approve}
        onCancel={() => setApproveOpen(false)}
      >
        <p>
          {initial.supplierName || "This expense"}
          {initial.total && (
            <>
              {" "}· <span className="font-medium text-foreground">{initial.currencyCode} {initial.total}</span>
            </>
          )}
        </p>
        <p className="mt-2">
          Approving locks these fields and records your approval in the audit trail. Approved expenses can be archived
          but not edited.
        </p>
        {warningCount > 0 && (
          <p className="mt-2 text-amber-700 dark:text-amber-50">
            {warningCount} {warningCount === 1 ? "warning" : "warnings"} still to check — approve only if you&apos;ve
            reviewed {warningCount === 1 ? "it" : "them"}.
          </p>
        )}
      </ConfirmDialog>
    </section>
  );
}
