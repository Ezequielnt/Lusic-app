"use client";

import { useOptimistic, useState, useTransition } from "react";
import { rateAlbum, rateArtist, rateTrack } from "@/lib/actions/ratings";
import { StarIcon, starFill } from "./star-icon";

const actions = { album: rateAlbum, artist: rateArtist, track: rateTrack };

/**
 * Interactive 5-record rating with halves. Click a record's left half for a half.
 * Clicking the record your rating ends on lowers it by a half instead, so from
 * 4 it goes 3.5, then 3; from 1, two clicks remove the rating.
 * `compact` is a small inline version for lists (tracklists).
 */
export function RateControl({
  target,
  targetId,
  initialScore,
  compact = false,
  label,
}: {
  target: "album" | "artist" | "track";
  targetId: string;
  initialScore: number | null;
  compact?: boolean;
  /** Accessible name of the star group. Defaults to "Rate this <target>". */
  label?: string;
}) {
  const [score, setOptimisticScore] = useOptimistic(initialScore);
  const [hover, setHover] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const shown = hover ?? score ?? 0;

  /** The score a click on `value` (1–10) gives: a half less when it lands on the current record. */
  function resultOf(value: number) {
    const sameRecord = score !== null && Math.ceil(score / 2) === Math.ceil(value / 2);
    return sameRecord ? score - 1 : value;
  }

  function rate(next: number | null) {
    setError(null);
    startTransition(async () => {
      setOptimisticScore(next);
      const result = await actions[target](targetId, next);
      if (!result.ok) setError(result.error);
    });
  }

  const stars = (
    <div
      className="flex"
      role="group"
      aria-label={label ?? `Rate this ${target}`}
      onMouseLeave={() => setHover(null)}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className="relative">
          <StarIcon fill={starFill(shown, i)} className={compact ? "size-6 sm:size-5" : "size-9 sm:size-8"} />
          {[2 * i + 1, 2 * i + 2].map((value) => {
            const next = resultOf(value);
            return (
              <button
                key={value}
                type="button"
                aria-label={next === value ? `${value / 2} out of 5` : next > 0 ? `Lower to ${next / 2}` : "Remove rating"}
                aria-pressed={score === value}
                onMouseEnter={() => setHover(next)}
                onFocus={() => setHover(next)}
                onBlur={() => setHover(null)}
                onClick={() => {
                  rate(next > 0 ? next : null);
                  setHover(null); // show the new score until the pointer moves again
                }}
                className={`absolute inset-y-0 w-1/2 cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-accent ${
                  value % 2 === 1 ? "left-0" : "right-0"
                }`}
              />
            );
          })}
        </span>
      ))}
    </div>
  );

  // On phones the compact control keeps away from the screen edge, so the last record is easy to tap.
  if (compact) {
    return (
      <div className="mr-3 flex flex-col items-end sm:mr-0">
        {stars}
        {error && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        {stars}
        <span className="min-w-16 text-sm text-muted" aria-live="polite">
          {shown ? `${shown / 2} / 5` : "Not rated"}
        </span>
      </div>
      {score !== null && (
        <button
          type="button"
          onClick={() => rate(null)}
          className="self-start text-xs text-muted underline-offset-4 hover:text-foreground hover:underline"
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
