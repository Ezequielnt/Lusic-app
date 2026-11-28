import type { RatingStats } from "@/lib/music/ratings";
import { StarIcon } from "./star-icon";

/** Community average plus a 10-bar histogram (½ star to 5 stars). */
export function RatingStatsView({ stats }: { stats: RatingStats }) {
  if (stats.count === 0) {
    return <p className="text-sm text-zinc-500">No ratings yet. Be the first!</p>;
  }

  const max = Math.max(...stats.distribution);

  return (
    <div className="flex items-end gap-4">
      <div className="flex flex-col">
        <span className="flex items-center gap-1 text-3xl font-semibold tabular-nums">
          {stats.average!.toFixed(1)}
          <StarIcon fill={1} className="size-6" />
        </span>
        <span className="text-xs text-zinc-500">
          {stats.count} rating{stats.count === 1 ? "" : "s"}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex h-12 items-end gap-0.5" aria-hidden="true">
          {stats.distribution.map((count, i) => (
            <div
              key={i}
              title={`${(i + 1) / 2} stars: ${count}`}
              className="flex-1 rounded-t-sm bg-zinc-400 dark:bg-zinc-600"
              style={{ height: `${max > 0 ? Math.max((count / max) * 100, count > 0 ? 8 : 2) : 2}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-zinc-500" aria-hidden="true">
          <span>½</span>
          <span>5</span>
        </div>
      </div>
    </div>
  );
}
