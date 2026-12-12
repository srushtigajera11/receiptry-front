import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type User = {
  id: string;
  email: string;
  organizationId: string;
  organizationName: string;
  role: "owner" | "reviewer";
  /** ISO time a one-click demo workspace is deleted; null for real accounts. */
  demoExpiresAt: string | null;
};

export const API_URL = process.env.API_URL ?? "http://localhost:4000";

// Server-side session check: forwards the browser's cookies to the API's
// /api/auth/me and redirects to /login when there is no valid session.
// Reads cookies(), so callers must render inside a <Suspense> boundary.
// cache() dedupes it, so the header and sidebar share one /me request.
export const getCurrentUser = cache(async (): Promise<User> => {
  const cookieHeader = (await cookies()).toString();

  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/login");
  }
  if (!response.ok) {
    throw new Error(`Session check failed with status ${response.status}`);
  }

  const data = (await response.json()) as { user: User };
  return data.user;
});
