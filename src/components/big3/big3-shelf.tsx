import Link from "next/link";
import type { FavoriteAlbum } from "@/lib/social/favorites";
import { BIG3_SIZE } from "@/lib/social/favorites";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { RemoveFromBig3 } from "./remove-from-big3";

/** A profile's Big 3: three favorite albums, numbered. */
export function Big3Shelf({ albums, isSelf, name }: { albums: FavoriteAlbum[]; isSelf: boolean; name: string }) {
  if (albums.length === 0 && !isSelf) return null;
  const empty = BIG3_SIZE - albums.length;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="big3-heading">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="big3-heading" className="text-sm font-semibold uppercase tracking-wide text-muted">
          {isSelf ? "Your Big 3" : `${name.split(" ")[0]}'s Big 3`}
        </h2>
        {isSelf && albums.length > 0 && (
          <Link href="/settings/profile#big3" className="text-xs text-muted underline-offset-4 hover:text-foreground hover:underline">
            Edit
          </Link>
        )}
      </div>
      <ol className="grid grid-cols-3 gap-3 sm:gap-4">
        {albums.map((album) => (
          <li key={album.albumId} className="group flex min-w-0 flex-col gap-2">
            <div className="relative">
              <Link href={`/album/${album.mbid}`} className="relative block">
                <Cover
                  src={album.coverUrl}
                  alt={`Cover of ${album.title}`}
                  size={250}
                  className="shadow-sm transition group-hover:opacity-90"
                />
                <span
                  className="absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-full bg-background/85 font-display text-xs font-bold tabular-nums shadow-sm backdrop-blur"
                  aria-hidden="true"
                >
                  {album.position}
                </span>
              </Link>
              {/* Outside the link, so removing doesn't open the album. */}
              {isSelf && <RemoveFromBig3 albumId={album.albumId} title={album.title} />}
            </div>
            <div className="min-w-0">
              <Link
                href={`/album/${album.mbid}`}
                className="line-clamp-2 text-sm font-medium leading-snug underline-offset-4 hover:underline"
              >
                {album.title}
              </Link>
              <ArtistCredit artists={album.artists} className="line-clamp-1 text-xs text-muted" />
            </div>
          </li>
        ))}
        {isSelf &&
          Array.from({ length: empty }, (_, i) => (
            <li key={`empty-${i}`}>
              <Link
                href="/search"
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed border-line-strong p-2 text-center text-xs text-muted transition hover:border-accent hover:text-foreground"
              >
                <span className="text-2xl leading-none" aria-hidden="true">
                  +
                </span>
                Add an album
              </Link>
            </li>
          ))}
      </ol>
    </section>
  );
}
