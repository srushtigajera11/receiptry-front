import type { ComponentType, SVGProps } from "react";
import type { AuditEvent, AuditEventType } from "../../../../lib/documents";
import { failureMessage, formatDate, formatDateTime, formatMoney } from "../../../../lib/format";
import {
  AlertIcon,
  ArchiveIcon,
  CheckIcon,
  DownloadIcon,
  PencilIcon,
  RefreshIcon,
  SparkIcon,
  UploadIcon,
} from "../../../../_components/icons";

type EventStyle = { label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; dot: string };

const EVENT_STYLES: Record<AuditEventType, EventStyle> = {
  uploaded: { label: "Uploaded", Icon: UploadIcon, dot: "bg-slate-100 text-slate-600 dark:bg-slate-400/25 dark:text-slate-50" },
  extraction_completed: { label: "Fields extracted", Icon: SparkIcon, dot: "bg-sky-50 text-sky-600 dark:bg-sky-400/25 dark:text-sky-50" },
  extraction_failed: { label: "Extraction failed", Icon: AlertIcon, dot: "bg-rose-50 text-rose-600 dark:bg-rose-400/25 dark:text-rose-50" },
  retry_requested: { label: "Retry requested", Icon: RefreshIcon, dot: "bg-slate-100 text-slate-600 dark:bg-slate-400/25 dark:text-slate-50" },
  field_edited: { label: "Fields edited", Icon: PencilIcon, dot: "bg-amber-50 text-amber-700 dark:bg-amber-400/25 dark:text-amber-50" },
  approved: { label: "Approved", Icon: CheckIcon, dot: "bg-emerald-50 text-emerald-600 dark:bg-emerald-400/25 dark:text-emerald-50" },
  archived: { label: "Archived", Icon: ArchiveIcon, dot: "bg-zinc-100 text-zinc-600 dark:bg-zinc-400/25 dark:text-zinc-50" },
  exported: { label: "Exported", Icon: DownloadIcon, dot: "bg-violet-50 text-violet-600 dark:bg-violet-400/25 dark:text-violet-50" },
};

// "Recognised Northwind (3 approved invoices), filled 2 fields from history"
function memoryLine(memory: unknown) {
  if (!memory || typeof memory !== "object") return null;
  const m = memory as { supplier?: unknown; invoiceCount?: unknown; filledFields?: unknown };
  if (typeof m.supplier !== "string") return null;
  const count = typeof m.invoiceCount === "number" ? m.invoiceCount : 0;
  const filled = Array.isArray(m.filledFields) ? m.filledFields.length : 0;
  return (
    <span className="mt-0.5 block text-violet-700 dark:text-violet-100">
      Recognised {m.supplier} ({count} approved {count === 1 ? "invoice" : "invoices"})
      {filled > 0 ? ` · filled ${filled} ${filled === 1 ? "field" : "fields"} from history` : ""}
    </span>
  );
}

// How the extractor read the file (audit event "source")
const EXTRACTION_SOURCES: Record<string, string> = {
  "pdf-text": "Read from the PDF's text",
  "pdf-ocr": "Scanned PDF, read with OCR",
  "image-ocr": "Photo, read with OCR",
};

const FIELD_LABELS: Record<string, string> = {
  supplierName: "Supplier",
  supplierTaxId: "GSTIN / tax ID",
  documentNumber: "Document number",
  issueDate: "Issue date",
  currencyCode: "Currency",
  subtotalMinor: "Subtotal",
  taxMinor: "Tax",
  totalMinor: "Total",
};
const FIELD_ORDER = Object.keys(FIELD_LABELS);

function formatFieldValue(field: string, value: unknown, currency: string | null) {
  if (value === null || value === undefined || value === "") return null;
  if (field.endsWith("Minor") && typeof value === "number") return formatMoney(value, currency) ?? String(value);
  if (field === "issueDate" && typeof value === "string") return formatDate(value) ?? value;
  return String(value);
}

function EditDiff({ event, currency }: { event: AuditEvent; currency: string | null }) {
  const before = event.before ?? {};
  const after = event.after ?? {};
  const fields = Object.keys(after).sort((a, b) => FIELD_ORDER.indexOf(a) - FIELD_ORDER.indexOf(b));
  // Amounts are shown in the currency that applied at the time of the edit
  const currencyAfter = typeof after.currencyCode === "string" ? after.currencyCode : currency;
  const currencyBefore = typeof before.currencyCode === "string" ? before.currencyCode : currency;

  return (
    <dl className="mt-1.5 space-y-1 rounded-lg bg-subtle/60 px-3 py-2 text-xs">
      {fields.map((field) => {
        const oldValue = formatFieldValue(field, before[field], currencyBefore);
        const newValue = formatFieldValue(field, after[field], currencyAfter);
        return (
          <div key={field} className="flex flex-wrap items-baseline gap-x-2">
            <dt className="w-28 shrink-0 text-muted">{FIELD_LABELS[field] ?? field}</dt>
            <dd className="min-w-0">
              <span className="text-rose-600 line-through decoration-rose-400/60 dark:text-rose-50">
                {oldValue ?? <em className="not-italic text-muted">empty</em>}
              </span>
              <span className="mx-1.5 text-muted" aria-label="changed to">→</span>
              <span className="font-medium text-emerald-700 dark:text-emerald-50">
                {newValue ?? <em className="not-italic text-muted">empty</em>}
              </span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function EventDetails({ event, currency }: { event: AuditEvent; currency: string | null }) {
  const after = event.after ?? {};
  switch (event.eventType) {
    case "field_edited":
      return <EditDiff event={event} currency={currency} />;
    case "extraction_failed":
      return typeof after.failureCode === "string" ? (
        <p className="mt-0.5 text-xs text-muted">
          {failureMessage(after.failureCode)} <span className="font-mono">({after.failureCode})</span>
        </p>
      ) : null;
    case "extraction_completed":
      return typeof after.durationMs === "number" ? (
        <p className="mt-0.5 text-xs text-muted">
          {typeof after.source === "string" && EXTRACTION_SOURCES[after.source] ? `${EXTRACTION_SOURCES[after.source]} · ` : ""}
          {typeof after.fieldsFound === "number" && typeof after.fieldsTotal === "number"
            ? `${after.fieldsFound} of ${after.fieldsTotal} fields found · `
            : ""}
          {typeof after.source === "string" && after.source !== "pdf-text" && typeof after.averageConfidence === "number"
            ? `OCR ${Math.round(after.averageConfidence * 100)}% sure · `
            : ""}
          {typeof after.attempt === "number" && after.attempt > 1 ? `Attempt ${after.attempt} · ` : ""}
          took {(after.durationMs / 1000).toFixed(1)} s
          {memoryLine(after.memory)}
        </p>
      ) : null;
    case "uploaded":
      return typeof after.duplicateOfDocumentId === "string" ? (
        <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-50">Same file as an earlier upload</p>
      ) : null;
    default:
      return null;
  }
}

// Full history of a document, oldest first (spec FR-6: preserve upload,
// extraction, edits, approval and retry events).
export default function AuditTimeline({ events, currency }: { events: AuditEvent[]; currency: string | null }) {
  return (
    <section className="rounded-2xl border border-line bg-card shadow-sm">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Activity</h3>
        <span className="text-xs text-muted">
          {events.length} {events.length === 1 ? "event" : "events"}
        </span>
      </div>

      {events.length === 0 ? (
        <p className="p-4 text-sm text-muted">No activity recorded yet.</p>
      ) : (
        <ol className="relative p-4">
          {events.map((event, index) => {
            const style = EVENT_STYLES[event.eventType] ?? EVENT_STYLES.uploaded;
            const isLast = index === events.length - 1;
            return (
              <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0">
                {!isLast && <span className="absolute left-[13px] top-7 h-[calc(100%-1.25rem)] w-px bg-line" aria-hidden="true" />}
                <span className={`relative flex size-7 shrink-0 items-center justify-center rounded-full ${style.dot}`}>
                  <style.Icon className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="text-sm font-medium">{style.label}</p>
                    <time dateTime={event.createdAt} className="text-xs text-muted">
                      {formatDateTime(event.createdAt)}
                    </time>
                  </div>
                  <p className="text-xs text-muted">{event.actor ? event.actor.email : "System"}</p>
                  <EventDetails event={event} currency={currency} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
