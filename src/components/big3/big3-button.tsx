"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addToBig3, removeFromBig3, replaceInBig3 } from "@/lib/actions/favorites";
import { Cover } from "@/components/music/cover";

export type Big3Pick = { albumId: string; title: string; coverUrl: string };

/** Album page toggle for the user's Big 3. */
export function Big3Button({
  albumId,
  inBig3,
  full,
  picks,
}: {
  albumId: string;
  inBig3: boolean;
  full: boolean;
  /** The current Big 3, best first, offered as places to swap into when it is full. */
  picks: Big3Pick[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [pending, startTransition] = useTransition();

  function toggle() {
    setError(null);
    startTransition(async () => {
      const result = await (inBig3 ? removeFromBig3 : addToBig3)(albumId);
      if (!result.ok) setError(result.error);
    });
  }

  function replace(replacedId: string) {
    setError(null);
    startTransition(async () => {
      const result = await replaceInBig3(replacedId, albumId);
      if (result.ok) setChoosing(false);
      else setError(result.error);
    });
  }

  if (full && !inBig3) {
    if (!choosing) {
      return (
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setChoosing(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line-strong text-sm font-medium transition hover:bg-surface"
          >
            <TrophyIcon />
            Swap into your Big 3
          </button>
          <p className="text-xs text-muted">
            Your Big 3 is full.{" "}
            <Link href="/settings/profile#big3" className="font-medium text-accent underline-offset-4 hover:underline">
              Manage it
            </Link>
          </p>
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-line p-3">
        <p className="text-sm font-medium">Which one should this album replace?</p>
        <ol className="flex flex-col gap-1">
          {picks.map((pick, i) => (
            <li key={pick.albumId}>
              <button
                type="button"
                onClick={() => replace(pick.albumId)}
                disabled={pending}
                aria-label={`Replace number ${i + 1}, ${pick.title}`}
                className="flex w-full items-center gap-2 rounded-lg p-1.5 text-left text-sm hover:bg-surface disabled:opacity-50"
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-on-accent tabular-nums">
                  {i + 1}
                </span>
                <span className="w-9 shrink-0">
                  <Cover src={pick.coverUrl} alt="" size={250} />
                </span>
                <span className="min-w-0 flex-1 truncate" title={pick.title}>
                  {pick.title}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => setChoosing(false)}
          disabled={pending}
          className="self-end rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-surface hover:text-foreground"
        >
          {pending ? "Saving…" : "Cancel"}
        </button>
        {error && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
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
