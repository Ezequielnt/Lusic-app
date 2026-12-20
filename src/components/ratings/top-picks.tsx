import type { FanFavorites } from "@/lib/music/tracks";

function Rank({ n }: { n: number }) {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-on-accent tabular-nums">
      {n}
    </span>
  );
}

/** A reviewer's top 3 songs of the album, shown with their review. */
export function TopPicksLine({ titles, className = "" }: { titles: string[]; className?: string }) {
  if (titles.length === 0) return null;
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-wide text-muted">Top 3</span>
      <ol className="contents">
        {titles.map((title, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1.5">
            <Rank n={i + 1} />
            <span className="truncate" title={title}>
              {title}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** "Fan favorites": the songs that show up most in listeners' top 3s. */
export function FanFavoritesCard({ favorites }: { favorites: FanFavorites }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Fan favorites</h2>
        <p className="text-xs text-muted">From {favorites.fans} listeners&apos; top 3s</p>
      </div>
      <ol className="flex flex-col gap-2">
        {favorites.songs.map((song, i) => (
          <li key={song.trackId} className="flex items-center gap-2 text-sm">
            <Rank n={i + 1} />
            <span className="min-w-0 truncate font-medium" title={song.title}>
              {song.title}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
