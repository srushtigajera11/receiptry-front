"use client";

// Click-to-source: every extracted value remembers where on the original it
// was read. Focusing a field in the review form highlights that spot on the
// document; clicking a highlighted spot on the document jumps to its field.

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { DocumentSource } from "@/app/lib/documents";

export const FIELD_LABELS: Record<string, string> = {
  supplierName: "Supplier",
  supplierTaxId: "GSTIN / tax ID",
  documentNumber: "Document number",
  issueDate: "Issue date",
  currencyCode: "Currency",
  subtotalMinor: "Subtotal",
  taxMinor: "Tax",
  totalMinor: "Total",
};

/** id of the review-form input for a field, so a click on the document can focus it. */
export const fieldInputId = (field: string) => `expense-field-${field}`;

type HighlightState = {
  active: string | null;
  setActive: (field: string | null) => void;
  regions: DocumentSource["regions"];
};

const HighlightContext = createContext<HighlightState>({ active: null, setActive: () => {}, regions: {} });

export function useHighlight() {
  return useContext(HighlightContext);
}

export function HighlightProvider({ regions, children }: { regions: DocumentSource["regions"]; children: ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  const value = useMemo(() => ({ active, setActive, regions }), [active, regions]);
  return <HighlightContext.Provider value={value}>{children}</HighlightContext.Provider>;
}

// ---------------------------------------------------------------------------

const KIND_LABEL: Record<string, string> = {
  "pdf-text": "Read from the PDF's text",
  "pdf-ocr": "Scanned PDF · OCR",
  "image-ocr": "Photo · OCR",
};

export function SourcePreview({
  documentId,
  fileUrl,
  isImage,
  filename,
  source,
}: {
  documentId: string;
  fileUrl: string;
  isImage: boolean;
  filename: string;
  source: DocumentSource;
}) {
  const { active, setActive, regions } = useHighlight();
  const [view, setView] = useState<"highlights" | "pdf">("highlights");
  const [page, setPage] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const activeBox = useRef<HTMLButtonElement | null>(null);
  const image = useRef<HTMLImageElement | null>(null);
  const activeRegion = active ? regions[active] : undefined;

  // Follow the active field to its page, then bring its box into view
  const [followed, setFollowed] = useState<string | null>(null);
  if (active !== followed) {
    setFollowed(active);
    if (activeRegion && activeRegion.page !== page) {
      setPage(activeRegion.page);
      setLoaded(false);
    }
    if (activeRegion && view !== "highlights") setView("highlights");
  }
  useEffect(() => {
    if (!active || !loaded) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeBox.current?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }, [active, loaded, page]);

  const pages = Math.max(1, source.pages);
  const imageUrl = isImage ? fileUrl : `/api/documents/${encodeURIComponent(documentId)}/pages/${page}`;

  // An image that finished loading before hydration never fires onLoad
  useEffect(() => {
    if (image.current?.complete && image.current.naturalWidth > 0) setLoaded(true);
  }, [imageUrl, view]);
  const onPage = Object.entries(regions).filter(([, region]) => region.page === page);

  function goToPage(next: number) {
    setPage(next);
    setLoaded(false);
  }

  function selectField(field: string) {
    setActive(field);
    // Move keyboard focus to the matching input so the reviewer can correct it straight away
    const input = document.getElementById(fieldInputId(field));
    if (input instanceof HTMLInputElement && !input.disabled) input.focus({ preventScroll: true });
  }

  return (
    <section aria-label="Original document" className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2">
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
          <span className="font-medium">Original document</span>
          {source.kind && KIND_LABEL[source.kind] && (
            <span className="rounded-full bg-subtle px-2 py-0.5 text-[11px]">{KIND_LABEL[source.kind]}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {pages > 1 && view === "highlights" && (
            <div className="flex items-center gap-1 text-xs text-muted">
              <button
                type="button"
                onClick={() => goToPage(page - 1)}
                disabled={page <= 1}
                aria-label="Previous page"
                className="rounded-md px-1.5 py-0.5 hover:bg-subtle disabled:opacity-40"
              >
                ‹
              </button>
              <span aria-live="polite">
                Page {page} of {pages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(page + 1)}
                disabled={page >= pages}
                aria-label="Next page"
                className="rounded-md px-1.5 py-0.5 hover:bg-subtle disabled:opacity-40"
              >
                ›
              </button>
            </div>
          )}
          {!isImage && (
            <div role="group" aria-label="Preview mode" className="flex rounded-lg border border-line p-0.5 text-xs">
              {(["highlights", "pdf"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setView(mode)}
                  aria-pressed={view === mode}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                    view === mode ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground"
                  }`}
                >
                  {mode === "highlights" ? "Highlights" : "PDF viewer"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {view === "pdf" && !isImage ? (
        <iframe src={fileUrl} title={`Preview of ${filename}`} className="h-[75vh] min-h-[480px] w-full bg-subtle/50" />
      ) : (
        <div className="max-h-[75vh] min-h-[320px] overflow-auto bg-subtle/50 p-4">
          <div className="relative mx-auto w-fit">
            {/* Plain <img>: the file streams from our API with auth cookies, so next/image optimisation doesn't apply */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={imageUrl}
              ref={image}
              src={imageUrl}
              alt={`Preview of ${filename}${pages > 1 ? `, page ${page}` : ""}`}
              onLoad={() => setLoaded(true)}
              className="block h-auto max-w-full rounded-md shadow-sm"
            />
            {loaded &&
              onPage.map(([field, region]) => {
                const isActive = field === active;
                const label = FIELD_LABELS[field] ?? field;
                return (
                  <button
                    key={field}
                    ref={isActive ? activeBox : undefined}
                    type="button"
                    onClick={() => selectField(field)}
                    aria-label={`${label}: read here${region.text ? ` (“${region.text.replace(/\s{2,}/g, " ")}”)` : ""}. Edit this field`}
                    aria-pressed={isActive}
                    className={`source-box ${isActive ? "source-box-active" : ""}`}
                    style={{
                      left: `${(region.x - 0.004) * 100}%`,
                      top: `${(region.y - 0.004) * 100}%`,
                      width: `${(region.w + 0.008) * 100}%`,
                      height: `${(region.h + 0.008) * 100}%`,
                    }}
                  >
                    {isActive && <span className="source-box-label">{label}</span>}
                  </button>
                );
              })}
          </div>
        </div>
      )}

      <p className="border-t border-line px-4 py-2 text-xs text-muted" aria-live="polite">
        {active ? (
          activeRegion ? (
            <>
              <span className="font-medium text-foreground">{FIELD_LABELS[active] ?? active}</span> read from
              {activeRegion.text ? <> “{activeRegion.text.replace(/\s{2,}/g, " ")}”</> : " the highlighted line"}
              {pages > 1 ? ` · page ${activeRegion.page}` : ""}
            </>
          ) : (
            <>
              <span className="font-medium text-foreground">{FIELD_LABELS[active] ?? active}</span> has no location on
              the document: not found, calculated from other fields, or typed by a reviewer.
            </>
          )
        ) : onPage.length > 0 ? (
          "Click a field, or a highlighted area, to see where each value was read."
        ) : (
          "No extracted values on this page."
        )}
      </p>
    </section>
  );
}

/** Small "show on document" button next to a form label. */
export function LocateButton({ field, label }: { field: string; label: string }) {
  const { active, setActive, regions } = useHighlight();
  if (!regions[field]) return null;
  const isActive = active === field;
  return (
    <button
      type="button"
      onClick={() => setActive(isActive ? null : field)}
      aria-label={`Show where ${label} was read on the document`}
      aria-pressed={isActive}
      title="Show on document"
      className={`ml-1.5 inline-flex size-5 items-center justify-center rounded-md transition-colors ${
        isActive ? "bg-accent text-accent-foreground" : "text-muted hover:bg-subtle hover:text-foreground"
      }`}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-3.5" aria-hidden="true">
        <circle cx="8" cy="8" r="5" />
        <circle cx="8" cy="8" r="1.5" fill="currentColor" stroke="none" />
        <path d="M8 1v2M8 13v2M1 8h2M13 8h2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
