"use client";

// Sidebar navigation: the document list by status, with live counts, like the
// folders of a mail app. Each link opens /dashboard with that status filter;
// the active one follows the URL.

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { DocumentStatus } from "../lib/documents";
import { DocumentsIcon, DownloadIcon } from "../_components/icons";

type Counts = Partial<Record<DocumentStatus, number>>;

const ITEMS: { status: DocumentStatus; label: string; dot: string }[] = [
  { status: "needs_review", label: "Needs review", dot: "bg-amber-500" },
  { status: "disputed", label: "Waiting on supplier", dot: "bg-blue-500" },
  { status: "approved", label: "Approved", dot: "bg-teal-600" },
  { status: "failed", label: "Failed", dot: "bg-red-500" },
  { status: "archived", label: "Archived", dot: "bg-stone-400" },
];

const itemClass = (active: boolean) =>
  `flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
    active ? "bg-accent-soft font-medium text-accent" : "text-stone-700 hover:bg-stone-100 hover:text-foreground"
  }`;

function Count({ value, active }: { value: number | undefined; active: boolean }) {
  if (value === undefined) return null;
  return <span className={`ml-auto text-xs tabular-nums ${active ? "text-accent" : "text-muted"}`}>{value}</span>;
}

/** Reads the URL to highlight the active status. Render inside <Suspense>. */
export default function SidebarNav({ counts }: { counts?: Counts }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const onList = pathname === "/dashboard";
  return <NavList counts={counts} onList={onList} status={onList ? params.get("status") : null} />;
}

/** The same links without counts or highlight: the Suspense fallback (no hooks). */
export function SidebarNavPlaceholder() {
  return <NavList onList={false} status={null} />;
}

function NavList({ counts, onList, status }: { counts?: Counts; onList: boolean; status: string | null }) {
  const total = counts ? Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0) : undefined;

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-3" aria-label="Main">
      <div className="space-y-0.5">
        <Link href="/dashboard" aria-current={onList && !status ? "page" : undefined} className={itemClass(onList && !status)}>
          <DocumentsIcon className="size-[18px] shrink-0" />
          All documents
          <Count value={total} active={onList && !status} />
        </Link>
      </div>

      <div>
        <p className="px-2.5 pb-1.5 text-xs font-medium text-muted">By status</p>
        <div className="space-y-0.5">
          {ITEMS.map((item) => {
            const active = status === item.status;
            return (
              <Link
                key={item.status}
                href={`/dashboard?status=${item.status}`}
                aria-current={active ? "page" : undefined}
                className={itemClass(active)}
              >
                <span className="flex size-[18px] shrink-0 items-center justify-center" aria-hidden="true">
                  <span className={`size-2 rounded-full ${item.dot}`} />
                </span>
                {item.label}
                <Count value={counts?.[item.status]} active={active} />
              </Link>
            );
          })}
        </div>
      </div>

      <div>
        <p className="px-2.5 pb-1.5 text-xs font-medium text-muted">Export</p>
        {/* Plain <a>: the CSV comes from the API through the /api rewrite */}
        <a href="/api/exports/expenses.csv" download className={itemClass(false)}>
          <DownloadIcon className="size-[18px] shrink-0" />
          Approved expenses (CSV)
          <Count value={counts?.approved} active={false} />
        </a>
      </div>
    </nav>
  );
}
