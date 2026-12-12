import { Suspense } from "react";
import type { ReactNode } from "react";
import { getCurrentUser } from "../lib/auth";
import { listDocuments } from "../lib/documents";
import LogoutButton from "../logout-button";
import Logo from "../_components/logo";
import { HeaderBand } from "../_components/page-backdrop";
import SidebarNav, { SidebarNavPlaceholder } from "./sidebar-nav";
import DemoBanner from "./demo-banner";

// App shell for every signed-in page: a sidebar (the document list by status
// with live counts, the CSV export, then the organization and account at the
// bottom) and the page on the cream canvas. On small screens the sidebar
// becomes a top bar. The shell is static; the parts that read the session
// stream in behind <Suspense> (Cache Components requires that for cookie reads).
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-canvas flex min-h-screen flex-1 text-foreground">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-gradient-to-b from-white to-[#f7efe3] md:flex">
        <div className="flex h-14 items-center border-b border-line px-4">
          <Logo />
        </div>

        <Suspense fallback={<SidebarNavPlaceholder />}>
          <SidebarNavWithCounts />
        </Suspense>

        <div className="p-3">
          <Suspense fallback={<div className="h-[104px] animate-pulse rounded-xl border border-line bg-card" />}>
            <AccountCard />
          </Suspense>
        </div>
      </aside>

      {/* isolate: the decorative background's -z-10 stays inside this column */}
      <div className="relative isolate flex min-w-0 flex-1 flex-col">
        <HeaderBand />
        {/* Small screens only: logo + log out */}
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-line bg-card px-4 md:hidden">
          <Logo />
          <LogoutButton />
        </header>

        <Suspense fallback={null}>
          <DemoBanner />
        </Suspense>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

// Status counts for the sidebar (one small request; refreshed with the page)
async function SidebarNavWithCounts() {
  const { statusCounts } = await listDocuments({ page: 1, limit: 1 });
  return <SidebarNav counts={statusCounts} />;
}

async function AccountCard() {
  const user = await getCurrentUser();
  const initials = user.organizationName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");

  return (
    <div className="rounded-xl border border-line bg-card p-3 shadow-sm">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-sm font-semibold text-accent">
          {initials || "R"}
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold" title={user.organizationName}>
            {user.organizationName}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted" title={user.email}>
            {user.email}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-medium capitalize text-stone-700">{user.role}</span>
        <LogoutButton />
      </div>
    </div>
  );
}
