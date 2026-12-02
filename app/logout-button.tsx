"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogoutIcon } from "./_components/icons";

export default function LogoutButton({ fullWidth = false }: { fullWidth?: boolean }) {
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
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-card px-2.5 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-subtle hover:text-foreground disabled:opacity-60 ${
        fullWidth ? "w-full justify-center" : ""
      }`}
    >
      <LogoutIcon className="size-4 shrink-0" aria-hidden="true" />
      {pending ? "Logging out…" : "Log out"}
    </button>
  );
}
