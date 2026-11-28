import { StarIcon, starFill } from "./star-icon";

/** Read-only star rating for a 1–10 score (half stars). */
export function Stars({ score, className = "size-4" }: { score: number; className?: string }) {
  return (
    <span className="inline-flex items-center" role="img" aria-label={`${score / 2} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <StarIcon key={i} fill={starFill(score, i)} className={className} />
      ))}
    </span>
  );
}

export function formatStars(score: number) {
  const stars = score / 2;
  return `${stars} star${stars === 1 ? "" : "s"}`;
}
