import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeftIcon } from "../../../../_components/icons";
import DocumentDetailView, { DocumentDetailSkeleton } from "./document-detail";

export const metadata: Metadata = {
  title: "Document · Receiptry",
};

// /dashboard/documents/[id]. The back link is part of the static shell; the
// id is request-time data (no generateStaticParams), so everything that needs
// it renders behind <Suspense>, as Cache Components requires.
export default function DocumentPage({ params }: PageProps<"/dashboard/documents/[id]">) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" />
        Back to documents
      </Link>

      <Suspense fallback={<DocumentDetailSkeleton />}>
        {params.then(({ id }) => (
          <DocumentDetailView id={id} />
        ))}
      </Suspense>
    </div>
  );
}
