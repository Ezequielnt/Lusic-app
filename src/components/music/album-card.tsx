import Link from "next/link";
import type { AlbumSummary } from "@/lib/music/catalog";
import { StarIcon } from "@/components/ratings/star-icon";
import { ArtistCredit } from "./artist-credit";
import { Cover } from "./cover";
import { albumTypeLabel } from "./labels";

export function AlbumCard({
  album,
  showArtist = true,
  stats,
}: {
  album: Omit<AlbumSummary, "artists"> & { artists?: AlbumSummary["artists"] };
  showArtist?: boolean;
  /** Community average (in stars) and number of ratings. */
  stats?: { average: number; ratingCount: number };
}) {
  const meta = [album.year, albumTypeLabel(album.type, album.secondaryTypes)].filter(Boolean).join(" · ");

  return (
    <article className="group flex flex-col gap-2">
      <Link href={`/album/${album.mbid}`} className="block">
        <Cover src={album.coverUrl} alt={`Cover of ${album.title}`} size={250} className="transition group-hover:opacity-90" />
      </Link>
      <div className="min-w-0">
        <Link href={`/album/${album.mbid}`} className="line-clamp-2 text-sm font-medium leading-snug hover:underline underline-offset-4">
          {album.title}
        </Link>
        {showArtist && album.artists && (
          <ArtistCredit artists={album.artists} linked={false} className="line-clamp-1 text-sm text-muted" />
        )}
        {stats ? (
          <p className="flex items-center gap-1 text-xs text-muted">
            <StarIcon fill={1} className="size-3.5" />
            <span className="font-medium text-foreground tabular-nums">{stats.average.toFixed(1)}</span>
            <span>
              · {stats.ratingCount} rating{stats.ratingCount === 1 ? "" : "s"}
            </span>
          </p>
        ) : (
          meta && <p className="text-xs text-muted">{meta}</p>
        )}
      </div>
    </article>
  );
}
