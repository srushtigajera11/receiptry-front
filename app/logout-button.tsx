"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogoutIcon } from "./_components/icons";

export default function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground disabled:opacity-60"
    >
      <LogoutIcon className="size-4" />
      {pending ? "Logging out…" : "Log out"}
    </button>
  );
}
