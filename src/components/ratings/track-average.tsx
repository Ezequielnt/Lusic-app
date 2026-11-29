"use client";

import { useState, useTransition } from "react";
import { rateAlbum } from "@/lib/actions/ratings";
import { StarIcon } from "./star-icon";

/**
 * The user's average over the tracks they rated, with a shortcut to use it
 * as their album rating (rounded to the nearest half star).
 */
export function YourTrackAverage({
  albumId,
  average,
  rated,
  total,
  albumScore,
}: {
  albumId: string;
  /** Average on the 1–10 scale. */
  average: number;
  rated: number;
  total: number;
  albumScore: number | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const rounded = Math.min(10, Math.max(1, Math.round(average)));

  function apply() {
    setError(null);
    startTransition(async () => {
      const result = await rateAlbum(albumId, rounded);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-surface p-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted">Your track average</span>
        <span className="flex items-center gap-1 font-semibold tabular-nums">
          <StarIcon fill={1} className="size-4" />
          {(average / 2).toFixed(2)}
        </span>
      </div>
      <p className="text-xs text-muted">
        From {rated} of {total} track{total === 1 ? "" : "s"}.
      </p>
      {albumScore !== rounded && (
        <button
          type="button"
          onClick={apply}
          disabled={pending}
          className="self-start text-xs font-medium text-accent underline-offset-4 hover:underline disabled:opacity-50"
        >
          {pending ? "Saving…" : `Use ${rounded / 2} stars as your album rating`}
        </button>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
