import type { DocumentStatus } from "../lib/documents";

// Colour only where a status asks for attention: amber (review), blue
// (waiting on supplier), red (failed). Approved uses the success teal; the
// rest stay neutral.
export const STATUS_META: Record<DocumentStatus, { label: string; badge: string; dot: string }> = {
  uploaded: {
    label: "Uploaded",
    badge: "bg-stone-100 text-stone-700",
    dot: "bg-stone-400",
  },
  processing: {
    label: "Processing",
    badge: "bg-stone-100 text-stone-700",
    dot: "bg-stone-500 animate-pulse",
  },
  needs_review: {
    label: "Needs review",
    badge: "bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
  },
  approved: {
    label: "Approved",
    badge: "bg-teal-50 text-teal-800",
    dot: "bg-teal-600",
  },
  disputed: {
    label: "Waiting on supplier",
    badge: "bg-blue-50 text-blue-800",
    dot: "bg-blue-500",
  },
  failed: {
    label: "Failed",
    badge: "bg-red-50 text-red-700",
    dot: "bg-red-500",
  },
  archived: {
    label: "Archived",
    badge: "bg-stone-100 text-stone-600",
    dot: "bg-stone-400",
  },
};

export default function StatusBadge({ status }: { status: DocumentStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ${meta.badge}`}>
      <span className={`size-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
