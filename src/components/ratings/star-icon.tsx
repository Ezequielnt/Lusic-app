// A vinyl record in the logo's proportions: the disc with its centre hole cut out
// (even-odd fill, so it reads on any background) and one faint groove.
const circle = (r: number) => `M${12 - r} 12a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const STAR_PATH = circle(10.5) + circle(1.7);

function Record({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style}>
      <path d={STAR_PATH} fill="currentColor" fillRule="evenodd" />
      <circle cx="12" cy="12" r="7.25" fill="none" stroke="var(--background)" strokeOpacity=".4" strokeWidth="1.1" />
    </svg>
  );
}

/**
 * A rating mark (a vinyl record) filled from the left by `fill` (0, 0.5 or 1).
 * The filled part uses the current text color of `filledClassName`.
 */
export function StarIcon({
  fill,
  className = "size-5",
  filledClassName = "text-star",
}: {
  fill: number;
  className?: string;
  filledClassName?: string;
}) {
  return (
    <span className={`relative inline-block shrink-0 ${className}`} aria-hidden="true">
      <Record className="absolute inset-0 size-full text-star-off" />
      {fill > 0 && (
        <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
          <Record className={`h-full ${filledClassName}`} style={{ width: `${100 / fill}%` }} />
        </span>
      )}
    </span>
  );
}

/** Fill amount (0, 0.5 or 1) of the star at `index` (0–4) for a 1–10 score. */
export function starFill(score: number, index: number) {
  return Math.max(0, Math.min(1, score / 2 - index));
}
