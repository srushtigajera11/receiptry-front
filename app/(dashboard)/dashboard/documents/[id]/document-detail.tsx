import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getDocument, type DocumentDetail, type ValidationIssue } from "../../../../lib/documents";
import { failureMessage, formatBytes, formatDate, formatDateTime, formatMoney } from "../../../../lib/format";
import StatusBadge, { STATUS_META } from "../../../../_components/status-badge";
import { AlertIcon, ArchiveIcon, CheckIcon, DownloadIcon, ExternalLinkIcon, FileIcon, ImageIcon, LinkIcon } from "../../../../_components/icons";
import ProcessButton from "../../process-button";
import ProcessingWatcher from "../../processing-watcher";
import EditableExpenseFields from "./editable-expense-fields";
import ArchiveButton from "./archive-button";
import AuditTimeline from "./audit-timeline";
import { HighlightProvider, SourcePreview } from "./source-highlight";
import { DeleteButton, DisputeBanner, DisputeHistory, DuplicateActions, ProblemPanel, ReopenButton, RestoreButton } from "./workflow-actions";

const DAY_MS = 24 * 60 * 60 * 1000;

export default async function DocumentDetailView({ id }: { id: string }) {
  const detail = await getDocument(id);
  if (!detail) notFound();

  const { document: doc, expense, source, memory, issues, duplicates, disputes, correctionFor, actions, disputeDraft, events } = detail;
  const openDispute = doc.status === "disputed" ? disputes.find((d) => !d.resolution) : undefined;
  const replacedBy = disputes.find((d) => d.resolution === "revised_invoice")?.correctionDocument ?? null;
  // Rendered on the server per request, so "now" is the request time
  const waitingDays = openDispute ? Math.max(0, Math.floor((new Date().getTime() - new Date(openDispute.raisedAt).getTime()) / DAY_MS)) : 0;
  const fileUrl = `/api/documents/${doc.id}/file`;
  const isImage = doc.contentType.startsWith("image/");
  const inProgress = doc.status === "uploaded" || doc.status === "processing";

  return (
    <>
      <ProcessingWatcher active={inProgress} />

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${
              isImage
                ? "bg-violet-50 text-violet-600 dark:bg-violet-400/25 dark:text-violet-50"
                : "bg-rose-50 text-rose-600 dark:bg-rose-400/25 dark:text-rose-50"
            }`}
          >
            {isImage ? <ImageIcon className="size-5" /> : <FileIcon className="size-5" />}
          </span>
          <div className="min-w-0">
            <h2 className="glass-title truncate text-xl font-semibold tracking-tight" title={doc.originalFilename}>
              {doc.originalFilename}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <StatusBadge status={doc.status} />
              <span>Uploaded {formatDateTime(doc.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatBytes(doc.sizeBytes)}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-start gap-2">
          {doc.status === "failed" && <ProcessButton documentId={doc.id} label="Retry" />}
          {actions.restore && <RestoreButton documentId={doc.id} />}
          {actions.reopen && <ReopenButton documentId={doc.id} />}
          {actions.archive && <ArchiveButton documentId={doc.id} filename={doc.originalFilename} />}
          {actions.delete && <DeleteButton documentId={doc.id} filename={doc.originalFilename} />}
          {doc.status === "uploaded" && <ProcessButton documentId={doc.id} label="Process" />}
          {doc.fileAvailable && (
            <>
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-subtle"
              >
                <ExternalLinkIcon className="size-4" /> Open
              </a>
              <a
                href={`${fileUrl}?download=1`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-subtle"
              >
                <DownloadIcon className="size-4" /> Download
              </a>
            </>
          )}
        </div>
      </div>

      {doc.status === "failed" && doc.failureCode && <FailureBanner code={doc.failureCode} attempts={doc.attemptCount} />}
      {(doc.status === "uploaded" || doc.status === "processing") && <ProgressBanner status={doc.status} />}
      {expense?.reviewStatus === "approved" && doc.status === "approved" && <ApprovedBanner expense={expense} />}
      {doc.status === "archived" && <ArchivedBanner replacedBy={replacedBy} />}
      {openDispute && (
        <DisputeBanner
          documentId={doc.id}
          dispute={openDispute}
          supplierName={expense?.supplierName ?? null}
          canResolve={actions.resolveDispute}
          waitingDays={waitingDays}
        />
      )}
      {correctionFor.length > 0 && <CorrectionBanner corrections={correctionFor} />}

      <HighlightProvider regions={source?.regions ?? {}}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* With source locations: a page image with click-to-source highlights; otherwise the plain preview */}
        {doc.fileAvailable && source && Object.keys(source.regions).length > 0 ? (
          <SourcePreview documentId={doc.id} fileUrl={fileUrl} isImage={isImage} filename={doc.originalFilename} source={source} />
        ) : (
          <FilePreview url={fileUrl} isImage={isImage} available={doc.fileAvailable} filename={doc.originalFilename} />
        )}

        <div className="space-y-5">
          {/* Checks matter while the invoice is open; on an archived one they're just noise */}
          {expense && doc.status !== "archived" && <IssuesCard issues={issues} />}
          <ProblemPanel documentId={doc.id} actions={actions} draft={disputeDraft} />
          {expense ? (
            <EditableExpenseFields
              documentId={doc.id}
              expense={expense}
              issues={issues}
              memory={memory}
              exceptionAvailable={actions.approveWithException || actions.suggestDispute}
            />
          ) : (
            <ExtractedFieldsCard expense={expense} issues={issues} status={doc.status} />
          )}
          {duplicates.length > 0 && doc.status !== "archived" && <DuplicatesCard documentId={doc.id} duplicates={duplicates} canArchive={actions.archive} />}
          <DisputeHistory disputes={disputes} />
          <ProcessingCard detail={detail} />
          <AuditTimeline events={events} currency={expense?.currencyCode ?? null} />
        </div>
      </div>
      </HighlightProvider>
    </>
  );
}

// ---------------------------------------------------------------------------
// Banners
// ---------------------------------------------------------------------------

function FailureBanner({ code, attempts }: { code: string; attempts: number }) {
  return (
    <div role="alert" className="flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm dark:border-white/30 dark:bg-rose-400/25">
      <AlertIcon className="mt-0.5 size-5 shrink-0 text-rose-600 dark:text-rose-50" />
      <div>
        <p className="font-medium text-rose-800 dark:text-rose-50">Processing failed</p>
        <p className="mt-0.5 text-rose-700 dark:text-rose-50">{failureMessage(code)}</p>
        <p className="mt-1 text-xs text-rose-600/80 dark:text-rose-50/70">
          Code <span className="font-mono">{code}</span> · {attempts} {attempts === 1 ? "attempt" : "attempts"} · use Retry to try again
        </p>
      </div>
    </div>
  );
}

function ApprovedBanner({ expense }: { expense: NonNullable<DocumentDetail["expense"]> }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm dark:border-white/30 dark:bg-emerald-400/25">
      <CheckIcon className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-50" />
      <div>
        <p className="font-medium text-emerald-800 dark:text-emerald-50">Approved</p>
        <p className="mt-0.5 text-emerald-700 dark:text-emerald-50">
          {expense.approvedBy ? <>By {expense.approvedBy.email}</> : "Approved"}
          {expense.approvedAt && <> on {formatDateTime(expense.approvedAt)}</>}. The fields are locked and ready for export.
        </p>
        {expense.approvalNote && (
          <p className="mt-2 rounded-lg bg-amber-100/70 px-3 py-2 text-amber-900 dark:bg-amber-400/20 dark:text-amber-50">
            <span className="font-medium">Approved with an exception:</span> {expense.approvalNote}
          </p>
        )}
      </div>
    </div>
  );
}

function ArchivedBanner({ replacedBy }: { replacedBy: { id: string; originalFilename: string } | null }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl border border-line bg-subtle p-4 text-sm">
      <ArchiveIcon className="mt-0.5 size-5 shrink-0 text-muted" />
      <div>
        <p className="font-medium">{replacedBy ? "Replaced by a revised invoice" : "Archived"}</p>
        {replacedBy ? (
          <p className="mt-0.5 text-muted">
            The supplier sent{" "}
            <Link href={`/dashboard/documents/${replacedBy.id}`} className="font-medium text-accent hover:underline">
              {replacedBy.originalFilename}
            </Link>{" "}
            to replace this invoice, so this one is closed and never exported.
          </p>
        ) : (
          <p className="mt-0.5 text-muted">This document is out of the active workflow. Its file and full history are kept below.</p>
        )}
      </div>
    </div>
  );
}

function CorrectionBanner({ corrections }: { corrections: DocumentDetail["correctionFor"] }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm dark:border-white/25 dark:bg-violet-400/20">
      <LinkIcon className="mt-0.5 size-5 shrink-0 text-violet-600 dark:text-violet-50" />
      <div className="space-y-0.5">
        {corrections.map((c) => (
          <p key={c.id} className="text-violet-900 dark:text-violet-50">
            The supplier&apos;s {c.resolution === "credit_note" ? "credit note" : "revised invoice"} for{" "}
            <Link href={`/dashboard/documents/${c.id}`} className="font-medium underline-offset-2 hover:underline">
              {c.originalFilename}
            </Link>
            , which was raised with them. Review and approve it as usual.
          </p>
        ))}
      </div>
    </div>
  );
}

function ProgressBanner({ status }: { status: "uploaded" | "processing" }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-800 dark:border-white/30 dark:bg-sky-400/25 dark:text-sky-50">
      <span className="size-2 animate-pulse rounded-full bg-sky-500" aria-hidden="true" />
      {status === "processing"
        ? "Reading the document… extracted fields will appear here automatically."
        : "Waiting to be processed."}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Preview
// ---------------------------------------------------------------------------

function FilePreview({ url, isImage, available, filename }: { url: string; isImage: boolean; available: boolean; filename: string }) {
  return (
    <section aria-label="Original document" className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
      <div className="border-b border-line px-4 py-2.5 text-xs font-medium text-muted">Original document</div>
      {!available ? (
        <div className="flex h-[480px] flex-col items-center justify-center gap-2 bg-subtle/50 px-6 text-center">
          <FileIcon className="size-8 text-muted/60" />
          <p className="text-sm font-medium">Preview not available</p>
          <p className="max-w-xs text-xs text-muted">The original file for this document isn&apos;t in storage (demo data has no files).</p>
        </div>
      ) : isImage ? (
        <div className="flex max-h-[75vh] min-h-[320px] items-center justify-center overflow-auto bg-subtle/50 p-4">
          {/* Plain <img>: the file streams from our API with auth cookies, so next/image optimisation doesn't apply */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={`Preview of ${filename}`} className="max-h-[70vh] w-auto max-w-full rounded-md object-contain shadow-sm" />
        </div>
      ) : (
        <iframe src={url} title={`Preview of ${filename}`} className="h-[75vh] min-h-[480px] w-full bg-subtle/50" />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

function Card({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function IssuesCard({ issues }: { issues: ValidationIssue[] }) {
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");

  if (issues.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-white/30 dark:bg-emerald-400/25 dark:text-emerald-50">
        <CheckIcon className="size-5 shrink-0" />
        All checks passed — ready for review.
      </div>
    );
  }

  return (
    <Card
      title="Checks"
      action={
        <span className="text-xs text-muted">
          {errors.length > 0 && <span className="text-rose-600 dark:text-rose-50">{errors.length} to fix</span>}
          {errors.length > 0 && warnings.length > 0 && " · "}
          {warnings.length > 0 && <span className="text-amber-700 dark:text-amber-50">{warnings.length} to check</span>}
        </span>
      }
    >
      <ul className="space-y-2">
        {[...errors, ...warnings].map((issue, index) => (
          <li key={`${issue.code}-${issue.field ?? index}`} className="flex gap-2.5 text-sm">
            <span
              className={`mt-1.5 size-2 shrink-0 rounded-full ${issue.severity === "error" ? "bg-rose-500" : "bg-amber-500"}`}
              aria-hidden="true"
            />
            <span>
              <span className="sr-only">{issue.severity === "error" ? "Error: " : "Warning: "}</span>
              {issue.message}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const FIELDS: { key: keyof NonNullable<DocumentDetail["expense"]>; label: string; kind: "text" | "date" | "money" }[] = [
  { key: "supplierName", label: "Supplier", kind: "text" },
  { key: "documentNumber", label: "Document number", kind: "text" },
  { key: "issueDate", label: "Issue date", kind: "date" },
  { key: "currencyCode", label: "Currency", kind: "text" },
  { key: "subtotalMinor", label: "Subtotal", kind: "money" },
  { key: "taxMinor", label: "Tax", kind: "money" },
  { key: "totalMinor", label: "Total", kind: "money" },
];

function ExtractedFieldsCard({
  expense,
  issues,
  status,
}: {
  expense: DocumentDetail["expense"];
  issues: ValidationIssue[];
  status: DocumentDetail["document"]["status"];
}) {
  if (!expense) {
    return (
      <Card title="Extracted fields">
        <p className="text-sm text-muted">
          {status === "failed"
            ? "Nothing was extracted because processing failed."
            : "Fields will appear once the document has been processed."}
        </p>
      </Card>
    );
  }

  return (
    <Card title="Extracted fields" action={<span className="text-xs text-muted">Editing comes on the review screen</span>}>
      <dl className="divide-y divide-line">
        {FIELDS.map(({ key, label, kind }) => {
          const raw = expense[key] as string | number | null;
          const value =
            raw === null || raw === ""
              ? null
              : kind === "money"
                ? formatMoney(raw as number, expense.currencyCode)
                : kind === "date"
                  ? formatDate(raw as string)
                  : String(raw);
          const fieldIssues = issues.filter((i) => i.field === key);
          const hasError = fieldIssues.some((i) => i.severity === "error");
          const hasWarning = !hasError && fieldIssues.length > 0;
          const confidence = expense.confidenceByField?.[key];

          return (
            <div key={key} className="flex items-baseline justify-between gap-4 py-2 first:pt-0 last:pb-0">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="flex items-center gap-2 text-right text-sm">
                {typeof confidence === "number" && confidence > 0 && confidence < 0.8 && (
                  <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-400/25 dark:text-amber-50">
                    {Math.round(confidence * 100)}%
                  </span>
                )}
                <span
                  className={`font-medium ${kind === "money" ? "tabular-nums" : ""} ${
                    hasError ? "text-rose-600 dark:text-rose-50" : hasWarning ? "text-amber-700 dark:text-amber-50" : ""
                  }`}
                >
                  {value ?? <span className="font-normal text-muted/70">Not found</span>}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
    </Card>
  );
}

function DuplicatesCard({
  documentId,
  duplicates,
  canArchive,
}: {
  documentId: string;
  duplicates: DocumentDetail["duplicates"];
  canArchive: boolean;
}) {
  return (
    <Card title="Possible duplicates">
      <ul className="space-y-2">
        {duplicates.map((dup) => (
          <li key={dup.id} className="flex items-center justify-between gap-3 text-sm">
            <Link href={`/dashboard/documents/${dup.id}`} className="min-w-0 truncate font-medium hover:text-accent hover:underline">
              {dup.originalFilename}
            </Link>
            <span className="shrink-0 text-xs text-muted">
              {dup.reason === "SAME_FILE" ? "Same file" : "Same supplier, number, date & total"} · {STATUS_META[dup.status].label}
            </span>
          </li>
        ))}
      </ul>
      <DuplicateActions documentId={documentId} duplicates={duplicates} canArchive={canArchive} />
    </Card>
  );
}

function ProcessingCard({ detail }: { detail: DocumentDetail }) {
  const { document: doc, expense } = detail;
  const rows: [string, ReactNode][] = [
    ["Status", <StatusBadge key="s" status={doc.status} />],
    ["Uploaded", formatDateTime(doc.createdAt)],
    ["Uploaded by", doc.uploadedBy.email],
    ["Last updated", formatDateTime(doc.updatedAt)],
    ["Processing attempts", String(doc.attemptCount)],
    ["File", `${doc.contentType === "application/pdf" ? "PDF" : doc.contentType.replace("image/", "").toUpperCase()} · ${formatBytes(doc.sizeBytes)}`],
  ];
  if (doc.failureCode) rows.push(["Failure code", <span key="f" className="font-mono text-xs">{doc.failureCode}</span>]);
  if (expense?.approvedAt) rows.push(["Approved", `${formatDateTime(expense.approvedAt)}${expense.approvedBy ? ` by ${expense.approvedBy.email}` : ""}`]);

  return (
    <Card title="Processing">
      <dl className="space-y-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 text-sm">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 truncate text-right">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Loading state
// ---------------------------------------------------------------------------

export function DocumentDetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading document">
      <div className="flex items-center gap-3">
        <div className="size-11 animate-pulse rounded-2xl bg-subtle" />
        <div className="space-y-2">
          <div className="h-5 w-64 animate-pulse rounded bg-subtle" />
          <div className="h-3.5 w-40 animate-pulse rounded bg-subtle" />
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="h-[480px] animate-pulse rounded-2xl border border-line bg-card" />
        <div className="space-y-5">
          <div className="h-12 animate-pulse rounded-2xl border border-line bg-card" />
          <div className="h-72 animate-pulse rounded-2xl border border-line bg-card" />
          <div className="h-48 animate-pulse rounded-2xl border border-line bg-card" />
        </div>
      </div>
    </div>
  );
}
