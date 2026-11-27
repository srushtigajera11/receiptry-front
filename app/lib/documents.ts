import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL } from "./auth";

export const DOCUMENT_STATUSES = [
  "uploaded",
  "processing",
  "needs_review",
  "approved",
  "disputed",
  "failed",
  "archived",
] as const;

export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export type DocumentListItem = {
  id: string;
  originalFilename: string;
  contentType: string;
  status: DocumentStatus;
  failureCode: string | null;
  createdAt: string;
  /** When the open dispute was raised (status "disputed"), else null. */
  disputedSince: string | null;
  expense: {
    supplierName: string | null;
    issueDate: string | null;
    currencyCode: string | null;
    totalMinor: number | null;
  } | null;
};

export type DocumentListResponse = {
  data: DocumentListItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  statusCounts: Record<DocumentStatus, number>;
};

export function isDocumentStatus(value: unknown): value is DocumentStatus {
  return typeof value === "string" && (DOCUMENT_STATUSES as readonly string[]).includes(value);
}

// Search/filter values as they appear in the URL (and are sent to the API as-is;
// the API validates them). Amounts are in major units, e.g. "1500.50".
export type ListFilters = {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: string;
  maxAmount?: string;
};

export const FILTER_KEYS = ["search", "dateFrom", "dateTo", "minAmount", "maxAmount"] as const;

export function filtersFromSearchParams(params: Record<string, string | string[] | undefined>): ListFilters {
  const filters: ListFilters = {};
  for (const key of FILTER_KEYS) {
    const value = params[key];
    if (typeof value === "string" && value.trim() !== "") filters[key] = value.trim();
  }
  return filters;
}

export function hasFilters(filters: ListFilters) {
  return FILTER_KEYS.some((key) => filters[key]);
}

export function appendFilters(query: URLSearchParams, filters: ListFilters) {
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value) query.set(key, value);
  }
  return query;
}

export class InvalidFiltersError extends Error {}

// GET /api/documents for the signed-in user's organization (the API scopes it).
// Reads cookies(), so callers must render inside a <Suspense> boundary.
export async function listDocuments(params: {
  page: number;
  status?: DocumentStatus | undefined;
  limit?: number;
  filters?: ListFilters;
}): Promise<DocumentListResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit ?? 10),
  });
  if (params.status) query.set("status", params.status);
  if (params.filters) appendFilters(query, params.filters);

  const response = await fetch(`${API_URL}/api/documents?${query}`, {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/login");
  }
  if (response.status === 400) {
    // Bad filter in the URL (e.g. a hand-edited date) — show it, don't crash the page
    const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new InvalidFiltersError(body?.error?.message ?? "Invalid filters.");
  }
  if (!response.ok) {
    throw new Error(`Loading documents failed with status ${response.status}`);
  }

  return (await response.json()) as DocumentListResponse;
}

export type ValidationIssue = {
  code: string;
  severity: "error" | "warning";
  field?: string;
  message: string;
};

export type DocumentDetail = {
  document: {
    id: string;
    originalFilename: string;
    contentType: string;
    sizeBytes: number;
    status: DocumentStatus;
    failureCode: string | null;
    attemptCount: number;
    createdAt: string;
    updatedAt: string;
    uploadedBy: { email: string };
    fileAvailable: boolean;
  };
  expense: {
    supplierName: string | null;
    supplierTaxId: string | null;
    documentNumber: string | null;
    issueDate: string | null;
    currencyCode: string | null;
    subtotalMinor: number | null;
    taxMinor: number | null;
    totalMinor: number | null;
    confidenceByField: Record<string, number> | null;
    reviewStatus: "needs_review" | "approved" | "archived" | "disputed";
    approvedAt: string | null;
    approvedBy: { email: string } | null;
    /** Why it was approved despite an error ("approve with exception"). */
    approvalNote: string | null;
    updatedAt: string;
  } | null;
  /** Where each extracted value was read on the original (null before extraction). */
  source: DocumentSource | null;
  /** Supplier recognised from approved history, and the fields it filled (null if none). */
  memory: SupplierMemory | null;
  issues: ValidationIssue[];
  duplicates: { id: string; originalFilename: string; status: DocumentStatus; reason: "SAME_FILE" | "SAME_DETAILS" }[];
  /** Problems raised with the supplier about this invoice, newest first. */
  disputes: Dispute[];
  /** Disputed invoices this document resolved as the supplier's correction. */
  correctionFor: { id: string; originalFilename: string; status: DocumentStatus; resolution: DisputeResolution | null }[];
  /** What the signed-in user may do now (decided by the API). */
  actions: DocumentActions;
  /** A ready-made message to the supplier (only while the invoice is in review). */
  disputeDraft: { subject: string; message: string; supplierEmail: string | null } | null;
  events: AuditEvent[];
};

export type DisputeResolution = "revised_invoice" | "credit_note" | "accepted" | "withdrawn";

export type Dispute = {
  id: string;
  subject: string;
  message: string;
  supplierEmail: string | null;
  raisedAt: string;
  raisedBy: { email: string };
  resolution: DisputeResolution | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  resolvedBy: { email: string } | null;
  correctionDocument: { id: string; originalFilename: string; status: DocumentStatus } | null;
};

export type DocumentActions = {
  approve: boolean;
  approveWithException: boolean;
  raiseDispute: boolean;
  /** The checks found a problem in the supplier's invoice itself. */
  suggestDispute: boolean;
  resolveDispute: boolean;
  archive: boolean;
  restore: boolean;
  reopen: boolean;
  reopenBlockedReason: string | null;
  delete: boolean;
  deleteBlockedReason: string | null;
};

export type SupplierMemory = {
  supplier: string;
  matchedBy: "gstin" | "name";
  invoiceCount: number;
  /** Fields filled or corrected from history: what was read on the page, and why. */
  filled: Record<string, { read: string | null; reason: string }>;
};

/** A value's location on its page, as fractions of the page size (top-left origin). */
export type SourceRegion = { page: number; x: number; y: number; w: number; h: number; text: string | null };

export type DocumentSource = {
  kind: "pdf-text" | "pdf-ocr" | "image-ocr" | null;
  pages: number;
  /** Keyed by expense field (supplierName, totalMinor…); only values still as extracted. */
  regions: Record<string, SourceRegion>;
};

export type AuditEventType =
  | "uploaded"
  | "extraction_completed"
  | "extraction_failed"
  | "field_edited"
  | "approved"
  | "archived"
  | "retry_requested"
  | "exported"
  | "dispute_raised"
  | "dispute_resolved"
  | "duplicate_dismissed"
  | "restored"
  | "reopened";

export type AuditEvent = {
  id: string;
  eventType: AuditEventType;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: string;
  actor: { email: string } | null; // null = system (worker)
};

// GET /api/documents/:id. Returns null when the document doesn't exist or
// belongs to another organization (the API answers 404 for both).
export async function getDocument(id: string): Promise<DocumentDetail | null> {
  const response = await fetch(`${API_URL}/api/documents/${encodeURIComponent(id)}`, {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
  });

  if (response.status === 401) redirect("/login");
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Loading the document failed with status ${response.status}`);
  }
  return (await response.json()) as DocumentDetail;
}
