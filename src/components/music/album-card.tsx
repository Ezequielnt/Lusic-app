import Link from "next/link";
import type { AlbumSummary } from "@/lib/music/catalog";
import { ArtistCredit } from "./artist-credit";
import { Cover } from "./cover";
import { albumTypeLabel } from "./labels";

export function AlbumCard({
  album,
  showArtist = true,
}: {
  album: Omit<AlbumSummary, "artists"> & { artists?: AlbumSummary["artists"] };
  showArtist?: boolean;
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
          <ArtistCredit artists={album.artists} linked={false} className="line-clamp-1 text-sm text-zinc-500" />
        )}
        {meta && <p className="text-xs text-zinc-500">{meta}</p>}
      </div>
    </article>
  );
}
