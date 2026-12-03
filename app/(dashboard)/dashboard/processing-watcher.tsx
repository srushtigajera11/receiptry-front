"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

// While a document on the page is being processed, re-render the server
// components now and then so its status updates without a manual reload.
//
//  - One refresh at a time: the next is scheduled only after the previous one
//    has finished (router.refresh inside a transition keeps `isPending` true
//    until the new page data has arrived). A fixed interval used to start new
//    refreshes while slow ones were still running, which then got cancelled.
//  - Backs off while nothing changes (3 s → 5 s → 10 s → 20 s → 30 s) and stops
//    after about 10 minutes, the point at which the API treats a job as lost.
//    Any change in what's processing (`watchKey`) starts over at 3 s.
//  - Paused while the tab is hidden; coming back refreshes soon.
// Renders nothing.

const DELAYS_MS = [3000, 5000, 10000, 20000, 30000];
/** 3+5+10+20 s, then 30 s each: ~10 minutes in total. */
const MAX_REFRESHES = 23;

export default function ProcessingWatcher({ active, watchKey = "" }: { active: boolean; watchKey?: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [count, setCount] = useState(0);
  const [visible, setVisible] = useState(true);

  // A new set of processing documents (or a status change) starts over
  const [seenKey, setSeenKey] = useState(watchKey);
  if (watchKey !== seenKey) {
    setSeenKey(watchKey);
    setCount(0);
  }

  useEffect(() => {
    const onChange = () => {
      const nowVisible = document.visibilityState === "visible";
      setVisible(nowVisible);
      if (nowVisible) setCount((c) => Math.min(c, 1)); // back soon after returning
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  useEffect(() => {
    if (!active || !visible || isPending || count >= MAX_REFRESHES) return;
    const delay = DELAYS_MS[Math.min(count, DELAYS_MS.length - 1)];
    const timer = setTimeout(() => {
      setCount((c) => c + 1);
      startTransition(() => router.refresh());
    }, delay);
    return () => clearTimeout(timer);
  }, [active, visible, isPending, count, router]);

  return null;
}
