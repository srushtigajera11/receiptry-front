import type { Metadata } from "next";
import { Suspense } from "react";
import DocumentsSection, { DocumentsSkeleton } from "./documents-section";
import UploadDropzone from "./upload-dropzone";

export const metadata: Metadata = {
  title: "Documents · Receiptry",
};

// The heading is static; the list reads searchParams + the session cookie, so
// it streams in behind <Suspense> (required by Cache Components).
export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div>
        <h2 className="glass-title text-2xl font-semibold tracking-tight">Documents</h2>
        <p className="mt-1 text-sm text-muted">Invoices and receipts uploaded to your organization.</p>
      </div>

      {/* Client Component, but needs no request data, so it's part of the static shell */}
      <UploadDropzone />

      <Suspense fallback={<DocumentsSkeleton />}>
        <DocumentsSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
