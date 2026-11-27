import type { DocumentStatus } from "../lib/documents";

// On glass (dark: variant) chips are tinted glass with white text; the dot carries the colour.
export const STATUS_META: Record<DocumentStatus, { label: string; badge: string; dot: string }> = {
  uploaded: {
    label: "Uploaded",
    badge: "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-300/25 dark:text-white dark:ring-white/30",
    dot: "bg-slate-400 dark:bg-slate-300",
  },
  processing: {
    label: "Processing",
    badge: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-300/25 dark:text-white dark:ring-white/30",
    dot: "bg-sky-500 dark:bg-sky-300 animate-pulse",
  },
  needs_review: {
    label: "Needs review",
    badge: "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-300/25 dark:text-white dark:ring-white/30",
    dot: "bg-amber-500 dark:bg-amber-300",
  },
  approved: {
    label: "Approved",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-300/25 dark:text-white dark:ring-white/30",
    dot: "bg-emerald-500 dark:bg-emerald-300",
  },
  disputed: {
    label: "Waiting on supplier",
    badge: "bg-orange-50 text-orange-800 ring-orange-600/20 dark:bg-orange-300/25 dark:text-white dark:ring-white/30",
    dot: "bg-orange-500 dark:bg-orange-300",
  },
  failed: {
    label: "Failed",
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-300/25 dark:text-white dark:ring-white/30",
    dot: "bg-rose-500 dark:bg-rose-300",
  },
  archived: {
    label: "Archived",
    badge: "bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-300/25 dark:text-white dark:ring-white/30",
    dot: "bg-zinc-400 dark:bg-zinc-300",
  },
};

export default function StatusBadge({ status }: { status: DocumentStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badge}`}
    >
      <span className={`size-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}
