import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// 10 MB file + room for the multipart wrapper. Keep in line with
// experimental.proxyClientMaxBodySize in next.config.ts.
const MAX_UPLOAD_REQUEST_BYTES = 11 * 1024 * 1024;

// Rejects oversized uploads before the /api rewrite forwards them. Without
// this, Next cuts the body off at proxyClientMaxBodySize, the API's early 413
// is lost while the proxy is still writing, and the client waits ~30 s for a 500.
export function proxy(request: NextRequest) {
  if (request.method !== "POST") return NextResponse.next();

  const length = Number(request.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_UPLOAD_REQUEST_BYTES) {
    return NextResponse.json(
      { error: { code: "FILE_TOO_LARGE", message: "Files can be at most 10 MB." } },
      { status: 413 },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/api/documents",
};
