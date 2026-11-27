import Link from "next/link";
import {
  DOCUMENT_STATUSES,
  appendFilters,
  filtersFromSearchParams,
  hasFilters,
  InvalidFiltersError,
  isDocumentStatus,
  listDocuments,
  type DocumentListItem,
  type DocumentListResponse,
  type DocumentStatus,
  type ListFilters,
} from "../../lib/documents";
import { formatDate, formatDateTime, formatMoney } from "../../lib/format";
import StatusBadge, { STATUS_META } from "../../_components/status-badge";
import ProcessButton from "./process-button";
import ProcessingWatcher from "./processing-watcher";
import FilterBar from "./filter-bar";
import { AlertIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, FileIcon, ImageIcon, InboxIcon } from "../../_components/icons";

const PAGE_SIZE = 10;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Builds /dashboard?status=…&page=…&search=… keeping the active filters
// (page 1 and "all" are left out of the URL)
function dashboardHref(status: DocumentStatus | undefined, page = 1, filters: ListFilters = {}) {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (page > 1) query.set("page", String(page));
  appendFilters(query, filters);
  const qs = query.toString();
  return qs ? `/dashboard?${qs}` : "/dashboard";
}

export default async function DocumentsSection({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const status = isDocumentStatus(params.status) ? params.status : undefined;
  const page = Math.max(1, Number.parseInt(String(params.page ?? "1"), 10) || 1);
  const filters = filtersFromSearchParams(params);

  let result;
  try {
    result = await listDocuments({ page, status, limit: PAGE_SIZE, filters });
  } catch (error) {
    if (!(error instanceof InvalidFiltersError)) throw error;
    // e.g. a hand-edited URL with dateFrom=2026-13-40 — keep the page usable
    return (
      <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <FilterBar filters={filters} status={status} />
        <div role="alert" className="flex items-center gap-3 px-4 py-6 text-sm text-rose-700 dark:text-rose-50">
          <AlertIcon className="size-5 shrink-0" />
          {error.message}
        </div>
      </section>
    );
  }

  return (
    <>
      <StatCards counts={result.statusCounts} />

      <section className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
        <FilterBar filters={filters} status={status} />
        <ResultsBar total={result.pagination.total} approvedCount={result.statusCounts.approved} filters={filters} />
        <StatusTabs active={status} counts={result.statusCounts} filters={filters} />
        {result.data.length === 0 ? (
          <EmptyState status={status} pageOutOfRange={result.pagination.total > 0} filters={filters} />
        ) : (
          <>
            <ProcessingWatcher
              active={result.data.some((doc) => doc.status === "uploaded" || doc.status === "processing")}
            />
            <DocumentTable documents={result.data} />
            <Pagination pagination={result.pagination} status={status} filters={filters} />
          </>
        )}
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Result count + CSV export
// ---------------------------------------------------------------------------

function describeFilters(filters: ListFilters) {
  const parts: string[] = [];
  if (filters.search) parts.push(`matching “${filters.search}”`);
  if (filters.dateFrom && filters.dateTo) parts.push(`issued ${formatDate(filters.dateFrom)} – ${formatDate(filters.dateTo)}`);
  else if (filters.dateFrom) parts.push(`issued from ${formatDate(filters.dateFrom)}`);
  else if (filters.dateTo) parts.push(`issued until ${formatDate(filters.dateTo)}`);
  if (filters.minAmount && filters.maxAmount) parts.push(`total ₹${filters.minAmount} – ₹${filters.maxAmount}`);
  else if (filters.minAmount) parts.push(`total ≥ ₹${filters.minAmount}`);
  else if (filters.maxAmount) parts.push(`total ≤ ₹${filters.maxAmount}`);
  return parts.join(", ");
}

function ResultsBar({ total, approvedCount, filters }: { total: number; approvedCount: number; filters: ListFilters }) {
  const filtered = hasFilters(filters);
  const description = describeFilters(filters);
  // The export uses the same filters but always only approved, non-archived records
  const exportHref = `/api/exports/expenses.csv${filtered ? `?${appendFilters(new URLSearchParams(), filters)}` : ""}`;

  return (
    <div className="flex flex-col gap-2 border-b border-line px-4 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted">
        <span className="font-medium text-foreground">{total}</span> {total === 1 ? "document" : "documents"}
        {filtered && <> {description}</>}
      </p>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted">
          {approvedCount === 0
            ? "No approved expenses to export"
            : `Exports ${approvedCount} approved ${approvedCount === 1 ? "expense" : "expenses"}${filtered ? " matching these filters" : ""}`}
        </span>
        {approvedCount > 0 ? (
          // Plain <a>: the CSV comes from the API through the /api rewrite (with the session cookie)
          <a
            href={exportHref}
            download
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-subtle"
          >
            <DownloadIcon className="size-4" /> Export CSV
          </a>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex shrink-0 cursor-not-allowed items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted/60"
          >
            <DownloadIcon className="size-4" /> Export CSV
          </span>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Summary cards
// ---------------------------------------------------------------------------

function StatCards({ counts }: { counts: DocumentListResponse["statusCounts"] }) {
  const total = DOCUMENT_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  const inProgress = counts.uploaded + counts.processing;

  const cards = [
    { label: "Total documents", value: total, hint: `${counts.archived} archived`, accent: "bg-accent" },
    {
      label: "Needs review",
      value: counts.needs_review,
      hint: counts.disputed > 0 ? `+${counts.disputed} with suppliers` : "Waiting for a reviewer",
      accent: "bg-amber-500",
    },
    { label: "Approved", value: counts.approved, hint: "Ready to export", accent: "bg-emerald-500" },
    {
      label: "In progress / failed",
      value: inProgress + counts.failed,
      hint: `${inProgress} in progress · ${counts.failed} failed`,
      accent: "bg-rose-500",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {cards.map((card) => (
        <div key={card.label} className="glass-fluted relative overflow-hidden rounded-2xl border p-4 shadow-sm">
          <span className={`absolute inset-y-0 left-0 w-1 ${card.accent}`} aria-hidden="true" />
          <p className="text-xs font-medium text-muted">{card.label}</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight">{card.value}</p>
          <p className="mt-1 truncate text-xs text-muted">{card.hint}</p>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Status filter tabs
// ---------------------------------------------------------------------------

function StatusTabs({
  active,
  counts,
  filters,
}: {
  active: DocumentStatus | undefined;
  counts: DocumentListResponse["statusCounts"];
  filters: ListFilters;
}) {
  const total = DOCUMENT_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  const tabs: { status: DocumentStatus | undefined; label: string; count: number }[] = [
    { status: undefined, label: "All", count: total },
    ...DOCUMENT_STATUSES.map((s) => ({ status: s, label: STATUS_META[s].label, count: counts[s] })),
  ];

  return (
    <nav
      aria-label="Filter by status"
      className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-3 [scrollbar-width:none]"
    >
      {tabs.map((tab) => {
        const isActive = tab.status === active;
        return (
          <Link
            key={tab.label}
            href={dashboardHref(tab.status, 1, filters)}
            aria-current={isActive ? "page" : undefined}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 pb-2.5 pt-1 text-sm font-medium transition-colors ${
              isActive
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:border-line hover:text-foreground"
            }`}
          >
            {tab.label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums leading-none ${
                isActive ? "bg-accent text-accent-foreground" : "bg-subtle text-muted"
              }`}
            >
              {tab.count}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Table
// ---------------------------------------------------------------------------

function DocumentTable({ documents }: { documents: DocumentListItem[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[840px] text-left text-sm">
        <thead>
          <tr className="border-b border-line bg-subtle/60 text-xs font-medium text-muted">
            <th scope="col" className="px-4 py-2.5 font-medium">Document</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Supplier</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Issue date</th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">Total</th>
            <th scope="col" className="px-4 py-2.5 font-medium">Uploaded</th>
            <th scope="col" className="px-4 py-2.5">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {documents.map((doc) => (
            <DocumentRow key={doc.id} doc={doc} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Placeholder = () => <span className="text-muted/60">—</span>;

function DocumentRow({ doc }: { doc: DocumentListItem }) {
  const isImage = doc.contentType.startsWith("image/");
  const TypeIcon = isImage ? ImageIcon : FileIcon;
  const total = formatMoney(doc.expense?.totalMinor, doc.expense?.currencyCode);
  const issueDate = formatDate(doc.expense?.issueDate);

  return (
    <tr className="transition-colors hover:bg-subtle/60">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
              isImage ? "bg-violet-50 text-violet-600 dark:bg-violet-400/25 dark:text-violet-50" : "bg-rose-50 text-rose-600 dark:bg-rose-400/25 dark:text-rose-50"
            }`}
          >
            <TypeIcon className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <Link
              href={`/dashboard/documents/${doc.id}`}
              className="block max-w-[240px] truncate font-medium hover:text-accent hover:underline"
              title={`View ${doc.originalFilename}`}
            >
              {doc.originalFilename}
            </Link>
            <p className="text-xs text-muted">
              {doc.failureCode ? (
                <span className="text-rose-600 dark:text-rose-50">{doc.failureCode.replaceAll("_", " ").toLowerCase()}</span>
              ) : doc.disputedSince ? (
                <span className="text-orange-700 dark:text-orange-50">Raised with supplier {formatDate(doc.disputedSince)}</span>
              ) : isImage ? (
                "Image"
              ) : (
                "PDF"
              )}
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={doc.status} />
      </td>
      <td className="max-w-[200px] truncate whitespace-nowrap px-4 py-3" title={doc.expense?.supplierName ?? undefined}>
        {doc.expense?.supplierName ?? <Placeholder />}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-muted">{issueDate ?? <Placeholder />}</td>
      <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">{total ?? <Placeholder />}</td>
      <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDateTime(doc.createdAt)}</td>
      <td className="px-4 py-3 text-right">
        {doc.status === "failed" && <ProcessButton documentId={doc.id} label="Retry" />}
        {doc.status === "uploaded" && <ProcessButton documentId={doc.id} label="Process" />}
      </td>
    </tr>
  );
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

function Pagination({
  pagination,
  status,
  filters,
}: {
  pagination: DocumentListResponse["pagination"];
  status: DocumentStatus | undefined;
  filters: ListFilters;
}) {
  const { page, limit, total, totalPages } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const base = "inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-sm font-medium";

  return (
    <div className="flex items-center justify-between gap-4 border-t border-line px-4 py-3">
      <p className="text-sm text-muted">
        Showing <span className="font-medium text-foreground">{from}</span>–
        <span className="font-medium text-foreground">{to}</span> of{" "}
        <span className="font-medium text-foreground">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={dashboardHref(status, page - 1, filters)} className={`${base} hover:bg-subtle`}>
            <ChevronLeftIcon className="size-4" /> Previous
          </Link>
        ) : (
          <span className={`${base} cursor-not-allowed text-muted/60`} aria-disabled="true">
            <ChevronLeftIcon className="size-4" /> Previous
          </span>
        )}
        {page < totalPages ? (
          <Link href={dashboardHref(status, page + 1, filters)} className={`${base} hover:bg-subtle`}>
            Next <ChevronRightIcon className="size-4" />
          </Link>
        ) : (
          <span className={`${base} cursor-not-allowed text-muted/60`} aria-disabled="true">
            Next <ChevronRightIcon className="size-4" />
          </span>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empty + loading states
// ---------------------------------------------------------------------------

function EmptyState({
  status,
  pageOutOfRange,
  filters,
}: {
  status: DocumentStatus | undefined;
  pageOutOfRange: boolean;
  filters: ListFilters;
}) {
  const filtered = hasFilters(filters);
  const title = pageOutOfRange
    ? "Nothing on this page"
    : filtered
      ? "No documents match your filters"
      : status
        ? `No ${STATUS_META[status].label.toLowerCase()} documents`
        : "No documents yet";
  const text = pageOutOfRange
    ? "This page is past the end of the list."
    : filtered
      ? "Try a different search, a wider date range or other amounts."
      : status
        ? "Documents with this status will show up here."
        : "Uploaded invoices and receipts will appear here once you add them.";

  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-subtle text-muted">
        <InboxIcon className="size-6" />
      </span>
      <h3 className="mt-4 text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      {(status || pageOutOfRange || filtered) && (
        <Link
          href={pageOutOfRange ? dashboardHref(status, 1, filters) : filtered ? dashboardHref(status) : "/dashboard"}
          className="mt-5 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground hover:opacity-90"
        >
          {pageOutOfRange ? "Back to first page" : filtered ? "Clear filters" : "View all documents"}
        </Link>
      )}
    </div>
  );
}

export function DocumentsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading documents">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[92px] animate-pulse rounded-2xl border border-line bg-card" />
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <div className="h-12 border-b border-line" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-4 py-3.5 last:border-0">
            <div className="size-9 animate-pulse rounded-lg bg-subtle" />
            <div className="h-3 w-48 animate-pulse rounded bg-subtle" />
            <div className="ml-auto h-3 w-24 animate-pulse rounded bg-subtle" />
          </div>
        ))}
      </div>
    </div>
  );
}
