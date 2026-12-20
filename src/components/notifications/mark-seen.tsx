"use client";

import { useEffect, useState } from "react";
import { markNotificationsSeen } from "@/lib/actions/notifications";

/** Marks the notifications as read once the page has been shown. */
export function MarkSeen({ unread }: { unread: boolean }) {
  useEffect(() => {
    if (unread) void markNotificationsSeen();
  }, [unread]);
  return null;
}

/**
 * A notification row, highlighted while unread. The first value is kept in state, so
 * the highlight stays for this visit after MarkSeen refreshes the page.
 */
export function NotificationRow({ unread, children }: { unread: boolean; children: React.ReactNode }) {
  const [highlight] = useState(unread);
  return (
    <li className={`flex gap-3 rounded-xl px-3 py-3 ${highlight ? "bg-accent/10" : ""}`}>
      {highlight && <span className="sr-only">New: </span>}
      {children}
    </li>
  );
}
