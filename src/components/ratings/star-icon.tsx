const STAR_PATH =
  "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";

/**
 * A star filled from the left by `fill` (0, 0.5 or 1).
 * The filled part uses the current text color of `filledClassName`.
 */
export function StarIcon({
  fill,
  className = "size-5",
  filledClassName = "text-amber-500",
}: {
  fill: number;
  className?: string;
  filledClassName?: string;
}) {
  return (
    <span className={`relative inline-block shrink-0 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="absolute inset-0 size-full text-zinc-300 dark:text-zinc-700">
        <path d={STAR_PATH} fill="currentColor" />
      </svg>
      {fill > 0 && (
        <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
          <svg viewBox="0 0 24 24" className={`h-full ${filledClassName}`} style={{ width: `${100 / fill}%` }}>
            <path d={STAR_PATH} fill="currentColor" />
          </svg>
        </span>
      )}
    </span>
  );
}

/** Fill amount (0, 0.5 or 1) of the star at `index` (0–4) for a 1–10 score. */
export function starFill(score: number, index: number) {
  return Math.max(0, Math.min(1, score / 2 - index));
}
