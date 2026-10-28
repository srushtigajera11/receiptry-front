import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL } from "./auth";

export const DOCUMENT_STATUSES = [
  "uploaded",
  "processing",
  "needs_review",
  "approved",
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

// GET /api/documents for the signed-in user's organization (the API scopes it).
// Reads cookies(), so callers must render inside a <Suspense> boundary.
export async function listDocuments(params: {
  page: number;
  status?: DocumentStatus | undefined;
  limit?: number;
}): Promise<DocumentListResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit ?? 10),
  });
  if (params.status) query.set("status", params.status);

  const response = await fetch(`${API_URL}/api/documents?${query}`, {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/login");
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
    reviewStatus: "needs_review" | "approved" | "archived";
    approvedAt: string | null;
    approvedBy: { email: string } | null;
    updatedAt: string;
  } | null;
  issues: ValidationIssue[];
  duplicates: { id: string; originalFilename: string; status: DocumentStatus; reason: "SAME_FILE" | "SAME_DETAILS" }[];
  events: AuditEvent[];
};

export type AuditEventType =
  | "uploaded"
  | "extraction_completed"
  | "extraction_failed"
  | "field_edited"
  | "approved"
  | "archived"
  | "retry_requested"
  | "exported";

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
