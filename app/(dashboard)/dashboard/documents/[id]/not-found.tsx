import Link from "next/link";
import { FileIcon } from "../../../../_components/icons";

// Shown when notFound() is called for an unknown id, or a document that
// belongs to another organization (the API treats both the same).
export default function DocumentNotFound() {
  return (
    <div className="flex flex-col items-center rounded-xl border border-line bg-card px-6 py-16 text-center shadow-sm">
      <span className="flex size-12 items-center justify-center rounded-full bg-subtle text-muted">
        <FileIcon className="size-6" />
      </span>
      <h2 className="mt-4 text-base font-semibold">Document not found</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">It may have been deleted, or the link is wrong.</p>
      <Link
        href="/dashboard"
        className="mt-5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
      >
        Back to documents
      </Link>
    </div>
  );
}
