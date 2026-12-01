import Link from "next/link";
import type { ActivityAlbum } from "@/lib/social/profiles";
import { formatLength } from "@/lib/music/tracks";
import { LikeButton } from "@/components/social/like-button";
import { ArtistCredit } from "./artist-credit";
import { Cover } from "./cover";

export type SongItem = { id: string; title: string; lengthMs: number | null; album: ActivityAlbum };

/**
 * Songs from different albums, each with its cover, artist and album.
 * Pass `likes` to show a heart per song (`likedIds` = the viewer's liked songs).
 */
export function SongList({
  songs,
  numbered = false,
  likes,
}: {
  songs: SongItem[];
  numbered?: boolean;
  likes?: { likedIds: Set<string>; signedIn: boolean; signInHref?: string };
}) {
  return (
    <ol className="flex flex-col divide-y divide-line">
      {songs.map((song, i) => {
        const length = formatLength(song.lengthMs);
        return (
          <li key={song.id} className="flex items-center gap-3 py-2.5 first:pt-0">
            {numbered && <span className="w-5 shrink-0 text-right text-sm text-muted tabular-nums">{i + 1}</span>}
            <Link href={`/album/${song.album.mbid}`} className="w-11 shrink-0">
              <Cover src={song.album.coverUrl} alt={`Cover of ${song.album.title}`} size={250} />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium" title={song.title}>
                {song.title}
              </span>
              <span className="truncate text-sm text-muted">
                <ArtistCredit artists={song.album.artists} linked={false} /> ·{" "}
                <Link href={`/album/${song.album.mbid}`} className="hover:underline underline-offset-4">
                  {song.album.title}
                </Link>
              </span>
            </div>
            {length && <span className="shrink-0 text-xs text-muted tabular-nums">{length}</span>}
            {likes && (
              <LikeButton
                target="track"
                id={song.id}
                label={song.title}
                likes={{ liked: likes.likedIds.has(song.id), canLike: likes.signedIn, signedIn: likes.signedIn }}
                signInHref={likes.signInHref}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
