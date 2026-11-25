import Link from "next/link";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { getCurrentUser } from "../lib/auth";
import LogoutButton from "../logout-button";
import Logo from "../_components/logo";
import { DocumentsIcon } from "../_components/icons";
import GlassBackdrop from "../_components/glass-backdrop";

// App shell for every signed-in page. The shell itself is static; only the
// parts that read the session (user menu, org card) stream in behind
// <Suspense>, which Cache Components requires for cookie reads.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="glass flex min-h-screen flex-1 text-foreground">
      <GlassBackdrop />
      <aside className="glass-fluted sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r md:flex">
        <div className="flex h-16 items-center border-b border-line px-5">
          <Logo />
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Workspace</p>
          <Link
            href="/dashboard"
            aria-current="page"
            className="flex items-center gap-3 rounded-lg bg-accent-soft px-3 py-2 text-sm font-medium text-accent"
          >
            <DocumentsIcon className="size-[18px]" />
            Documents
          </Link>
        </nav>

        <div className="border-t border-line p-3">
          <Suspense fallback={<div className="h-14 animate-pulse rounded-lg bg-subtle" />}>
            <OrganizationCard />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-fluted sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="md:hidden">
              <Logo />
            </div>
            <div className="hidden min-w-0 md:block">
              <h1 className="truncate text-sm font-semibold">Invoice workspace</h1>
              <p className="truncate text-xs text-muted">Manage and review your documents</p>
            </div>
          </div>

          <Suspense fallback={<div className="h-8 w-40 animate-pulse rounded-lg bg-subtle" />}>
            <UserMenu />
          </Suspense>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();
  const initials = user.email.slice(0, 2).toUpperCase();

  return (
    <div className="flex min-w-0 shrink-0 items-center gap-3">
      <div className="hidden min-w-0 items-center gap-2.5 sm:flex">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
          {initials}
        </span>
        {/* Long emails are cut with "…" (full address on hover) instead of wrapping */}
        <div className="min-w-0 leading-tight">
          <p className="max-w-[12rem] truncate text-sm font-medium lg:max-w-[18rem]" title={user.email}>
            {user.email}
          </p>
          <p className="text-xs capitalize text-muted">{user.role}</p>
        </div>
      </div>
      <LogoutButton />
    </div>
  );
}

async function OrganizationCard() {
  const user = await getCurrentUser();

  return (
    <div className="flex items-center gap-3 rounded-lg bg-subtle px-3 py-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-card text-xs font-semibold ring-1 ring-line">
        {user.organizationName.slice(0, 1).toUpperCase()}
      </span>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-medium">{user.organizationName}</p>
        <p className="text-xs text-muted">Organization</p>
      </div>
    </div>
  );
}
