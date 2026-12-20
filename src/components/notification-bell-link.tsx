"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const POLL_MS = 60_000;

/**
 * The bell is rendered by the root layout, which client-side navigation never
 * re-renders, so the server count would go stale. This keeps it fresh: it checks
 * again on every page change, when the tab or app comes back into view, and every
 * minute while it is visible.
 */
export function NotificationBellLink({ initialUnread }: { initialUnread: number }) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(initialUnread);
  // A server refresh (e.g. after opening /notifications) sends a new count: take it.
  const [lastInitial, setLastInitial] = useState(initialUnread);
  if (initialUnread !== lastInitial) {
    setLastInitial(initialUnread);
    setUnread(initialUnread);
  }

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/notifications/unread", { cache: "no-store" });
        if (!res.ok) return;
        const data: { unread?: unknown } = await res.json();
        if (!cancelled && typeof data.unread === "number") setUnread(data.unread);
      } catch {
        // offline or a deploy in progress: keep the last count
      }
    }

    check();
    const timer = setInterval(check, POLL_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [pathname]);

  const shown = pathname === "/notifications" ? 0 : unread;
  const badge = shown >= 10 ? "9+" : String(shown);
  const label = shown > 0 ? `Notifications (${badge} new)` : "Notifications";

  return (
    <Link
      href="/notifications"
      aria-label={label}
      title={label}
      className="relative flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {shown > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-on-accent tabular-nums">
          {badge}
        </span>
      )}
    </Link>
  );
}
