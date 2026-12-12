import Link from "next/link";
import { getCurrentUser } from "../lib/auth";

// Shown only inside a one-click demo workspace: says what it is, when it goes
// away, and how to keep your own work.
export default async function DemoBanner() {
  const user = await getCurrentUser();
  if (!user.demoExpiresAt) return null;

  const hoursLeft = Math.max(1, Math.ceil((new Date(user.demoExpiresAt).getTime() - Date.now()) / 3_600_000));

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 md:px-8">
      <p>
        <span className="font-medium">Demo workspace.</span> Sample invoices only; this workspace and everything in it is
        deleted in about {hoursLeft} {hoursLeft === 1 ? "hour" : "hours"}.
      </p>
      <Link href="/signup" className="font-medium text-accent underline underline-offset-4 hover:text-accent-hover">
        Create your own workspace
      </Link>
    </div>
  );
}
