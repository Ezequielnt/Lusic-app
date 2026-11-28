import type { RankedAlbum } from "@/lib/music/discover";
import { AlbumCard } from "./album-card";

/** A horizontally scrolling shelf of albums (no half-empty grid rows). */
export function AlbumRow({ albums }: { albums: RankedAlbum[] }) {
  return (
    <ul className="shelf -mx-4 flex scroll-px-4 gap-4 px-4 pb-3">
      {albums.map((album) => (
        <li key={album.mbid} className="w-36 shrink-0 snap-start sm:w-40 lg:w-44">
          <AlbumCard album={album} stats={album} />
        </li>
      ))}
    </ul>
  );
}
