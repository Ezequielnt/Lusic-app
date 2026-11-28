"use client";

import { useOptimistic, useState, useTransition } from "react";
import { rateAlbum, rateArtist } from "@/lib/actions/ratings";
import { StarIcon, starFill } from "./star-icon";

/**
 * Interactive 5-star rating with half stars. Click a star's left half for
 * a half star; click your current rating again to remove it.
 */
export function RateControl({
  target,
  targetId,
  initialScore,
}: {
  target: "album" | "artist";
  targetId: string;
  initialScore: number | null;
}) {
  const [score, setOptimisticScore] = useOptimistic(initialScore);
  const [hover, setHover] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const shown = hover ?? score ?? 0;

  function rate(next: number | null) {
    setError(null);
    startTransition(async () => {
      setOptimisticScore(next);
      const action = target === "album" ? rateAlbum : rateArtist;
      const result = await action(targetId, next);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <div
          className="flex"
          role="group"
          aria-label={`Rate this ${target}`}
          onMouseLeave={() => setHover(null)}
        >
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="relative">
              <StarIcon fill={starFill(shown, i)} className="size-9 sm:size-8" />
              {[2 * i + 1, 2 * i + 2].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value / 2} stars`}
                  aria-pressed={score === value}
                  onMouseEnter={() => setHover(value)}
                  onFocus={() => setHover(value)}
                  onBlur={() => setHover(null)}
                  onClick={() => rate(score === value ? null : value)}
                  className={`absolute inset-y-0 w-1/2 cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-foreground ${
                    value % 2 === 1 ? "left-0" : "right-0"
                  }`}
                />
              ))}
            </span>
          ))}
        </div>
        <span className="min-w-16 text-sm text-zinc-500" aria-live="polite">
          {shown ? `${shown / 2} / 5` : "Not rated"}
        </span>
      </div>
      {score !== null && (
        <button
          type="button"
          onClick={() => rate(null)}
          className="self-start text-xs text-zinc-500 underline-offset-4 hover:text-foreground hover:underline"
        >
          Remove rating
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
