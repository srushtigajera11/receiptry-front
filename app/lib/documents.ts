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
