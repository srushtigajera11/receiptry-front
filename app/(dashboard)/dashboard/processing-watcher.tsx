"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const REFRESH_MS = 3000;

// While any document on the page is uploaded/processing, re-render the server
// components every few seconds so statuses update without a manual reload.
// Renders nothing; stops as soon as nothing is in progress or the tab is hidden.
export default function ProcessingWatcher({ active }: { active: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [active, router]);

  return null;
}
