import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "../../lib/auth";
import LogoutButton from "../../logout-button";

export const metadata: Metadata = {
  title: "Dashboard · Receiptry",
};

// Placeholder dashboard for Day 2: proves the session works. The real app
// shell and document list come on Day 3.
export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      {/* Reads the session cookie, so it must stream in behind a boundary */}
      <Suspense fallback={<p className="mt-4 text-sm text-neutral-500">Checking your session…</p>}>
        <CurrentUser />
      </Suspense>
    </main>
  );
}

async function CurrentUser() {
  const user = await getCurrentUser();

  return (
    <div className="mt-4 flex items-center justify-between gap-4 rounded-md border border-neutral-200 p-4 dark:border-neutral-800">
      <div className="text-sm">
        <p>
          Signed in as <span className="font-medium">{user.email}</span>
        </p>
        <p className="text-neutral-500">
          {user.organizationName} · {user.role}
        </p>
      </div>
      <LogoutButton />
    </div>
  );
}
