import { StarIcon, starFill } from "./star-icon";

/** Read-only rating (vinyl records, halves allowed) for a 1–10 score. */
export function Stars({ score, className = "size-4" }: { score: number; className?: string }) {
  return (
    <span className="inline-flex items-center" role="img" aria-label={`${score / 2} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <StarIcon key={i} fill={starFill(score, i)} className={className} />
      ))}
    </span>
  );
}
