import Form from "next/form";
import Link from "next/link";
import type { DocumentStatus, ListFilters } from "../../lib/documents";
import { hasFilters } from "../../lib/documents";

const inputClass =
  "w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20";

// Search + filters as a GET form: submitting navigates to
// /dashboard?search=…&dateFrom=… (client-side via next/form, plain HTML
// without JS). Filters live in the URL, so results can be bookmarked/shared.
// Submitting starts again at page 1; the current status tab is kept.
export default function FilterBar({ filters, status }: { filters: ListFilters; status: DocumentStatus | undefined }) {
  const active = hasFilters(filters);
  const clearHref = status ? `/dashboard?status=${status}` : "/dashboard";

  return (
    <Form action="/dashboard" className="grid gap-3 border-b border-line p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto]">
      {status && <input type="hidden" name="status" value={status} />}

      <label className="block sm:col-span-2 lg:col-span-1">
        <span className="sr-only">Search</span>
        <input
          type="search"
          name="search"
          defaultValue={filters.search ?? ""}
          placeholder="Search supplier, file name or number…"
          maxLength={255}
          className={inputClass}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted lg:sr-only">Issued from</span>
        <input type="date" name="dateFrom" defaultValue={filters.dateFrom ?? ""} aria-label="Issued from" title="Issued from" className={inputClass} />
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted lg:sr-only">Issued to</span>
        <input type="date" name="dateTo" defaultValue={filters.dateTo ?? ""} aria-label="Issued to" title="Issued to" className={inputClass} />
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted lg:sr-only">Min total</span>
        <input
          type="text"
          inputMode="decimal"
          name="minAmount"
          defaultValue={filters.minAmount ?? ""}
          placeholder="Min ₹"
          aria-label="Minimum total"
          pattern="\d{1,12}(\.\d{1,2})?"
          title="Amount in rupees, e.g. 1500 or 1500.50"
          className={`${inputClass} tabular-nums`}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted lg:sr-only">Max total</span>
        <input
          type="text"
          inputMode="decimal"
          name="maxAmount"
          defaultValue={filters.maxAmount ?? ""}
          placeholder="Max ₹"
          aria-label="Maximum total"
          pattern="\d{1,12}(\.\d{1,2})?"
          title="Amount in rupees, e.g. 1500 or 1500.50"
          className={`${inputClass} tabular-nums`}
        />
      </label>

      <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-1">
        <button
          type="submit"
          className="flex-1 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-opacity hover:opacity-90 lg:flex-none"
        >
          Apply
        </button>
        {active && (
          <Link href={clearHref} className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:text-foreground">
            Clear
          </Link>
        )}
      </div>
    </Form>
  );
}
