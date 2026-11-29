"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addToBig3, removeFromBig3 } from "@/lib/actions/favorites";

/** Album page toggle for the user's Big 3. */
export function Big3Button({ albumId, inBig3, full }: { albumId: string; inBig3: boolean; full: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    setError(null);
    startTransition(async () => {
      const result = await (inBig3 ? removeFromBig3 : addToBig3)(albumId);
      if (!result.ok) setError(result.error);
    });
  }

  if (full && !inBig3) {
    return (
      <p className="text-xs text-muted">
        Your Big 3 is full.{" "}
        <Link href="/settings/profile#big3" className="font-medium text-accent underline-offset-4 hover:underline">
          Manage it
        </Link>
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={inBig3}
        className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition disabled:opacity-50 ${
          inBig3
            ? "border-accent bg-accent/10 text-accent hover:bg-accent/15"
            : "border-line-strong hover:bg-surface"
        }`}
      >
        <TrophyIcon filled={inBig3} />
        {pending ? "Saving…" : inBig3 ? "In your Big 3" : "Add to your Big 3"}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function TrophyIcon({ filled = false, className = "size-4" }: { filled?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M17 6h3v1a3 3 0 0 1-3 3M7 6H4v1a3 3 0 0 0 3 3" fill="none" />
      <path d="M12 14v4M8 21h8M9.5 18h5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
