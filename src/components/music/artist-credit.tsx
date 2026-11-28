import Link from "next/link";
import { Fragment } from "react";
import type { CreditedArtist } from "@/lib/music/catalog";

/** Renders an artist credit such as "Artist A feat. Artist B", with links. */
export function ArtistCredit({
  artists,
  linked = true,
  className = "",
}: {
  artists: CreditedArtist[];
  linked?: boolean;
  className?: string;
}) {
  if (artists.length === 0) return <span className={className}>Unknown artist</span>;

  return (
    <span className={className}>
      {artists.map((artist) => (
        <Fragment key={artist.mbid}>
          {linked ? (
            <Link href={`/artist/${artist.mbid}`} className="hover:underline underline-offset-4">
              {artist.name}
            </Link>
          ) : (
            artist.name
          )}
          {artist.joinPhrase}
        </Fragment>
      ))}
    </span>
  );
}
