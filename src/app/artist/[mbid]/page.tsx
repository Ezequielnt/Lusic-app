import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getArtist, isMbid, type ArtistDetail } from "@/lib/music/catalog";
import { AlbumCard } from "@/components/music/album-card";
import { ArtistImage } from "@/components/music/artist-image";
import { WikiDescription } from "@/components/music/wiki-description";
import { getArtistDescription } from "@/lib/music/description";
import { RateControl } from "@/components/ratings/rate-control";
import { RatingStatsView } from "@/components/ratings/rating-stats";
import { SignInPrompt } from "@/components/ratings/sign-in-prompt";
import { getArtistRatingStats, getUserArtistRating } from "@/lib/music/ratings";
import { getSession } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/artist/[mbid]">): Promise<Metadata> {
  const { mbid } = await params;
  const artist = isMbid(mbid) ? await getArtist(mbid).catch(() => null) : null;
  return { title: artist?.name ?? "Artist" };
}

export default function ArtistPage({ params }: PageProps<"/artist/[mbid]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <Suspense fallback={<ArtistSkeleton />}>
        {params.then(({ mbid }) => (
          <ArtistView mbid={mbid} />
        ))}
      </Suspense>
    </main>
  );
}

async function ArtistView({ mbid }: { mbid: string }) {
  if (!isMbid(mbid)) notFound();
  const artist = await getArtist(mbid);
  if (!artist) notFound();

  const sections = groupDiscography(artist.albums);

  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <ArtistImage
          name={artist.name}
          releaseMbids={artist.imageMbids}
          size={500}
          priority
          className="size-28 text-2xl shadow-sm sm:size-32"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{artist.name}</h1>
          {artist.disambiguation && <p className="text-sm text-muted">{artist.disambiguation}</p>}
        </div>
      </header>

      <Suspense fallback={<BioSkeleton />}>
        <ArtistBio artistId={artist.id} mbid={artist.mbid} />
      </Suspense>

      <Suspense fallback={<div className="h-28 animate-pulse rounded-xl bg-surface" />}>
        <ArtistRating artistId={artist.id} mbid={artist.mbid} />
      </Suspense>

      {sections.length === 0 && <p className="text-muted">No albums or EPs found for this artist.</p>}

      {sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">
            {section.title} <span className="font-normal text-muted">({section.albums.length})</span>
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {section.albums.map((album) => (
              <li key={album.mbid}>
                <AlbumCard album={album} showArtist={false} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="text-xs text-muted">
        Data from{" "}
        <a
          href={`https://musicbrainz.org/artist/${artist.mbid}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          MusicBrainz
        </a>
        .
      </p>
    </article>
  );
}

/** Wikipedia biography. The first visit looks it up, so it streams in on its own. */
async function ArtistBio({ artistId, mbid }: { artistId: string; mbid: string }) {
  const description = await getArtistDescription(artistId, mbid);
  if (!description) return null;
  return (
    <section className="-mt-4 flex max-w-3xl flex-col gap-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">About</h2>
      <WikiDescription description={description} />
    </section>
  );
}

function BioSkeleton() {
  return (
    <div className="-mt-4 flex max-w-3xl flex-col gap-2" aria-hidden="true">
      <div className="h-3.5 w-full animate-pulse rounded bg-surface" />
      <div className="h-3.5 w-full animate-pulse rounded bg-surface" />
      <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface" />
    </div>
  );
}

/** Ratings of the artist. Reads the session, so it streams in separately. */
async function ArtistRating({ artistId, mbid }: { artistId: string; mbid: string }) {
  const session = await getSession();
  const userId = session?.user.id;
  const [stats, myScore] = await Promise.all([
    getArtistRatingStats(artistId),
    userId ? getUserArtistRating(userId, artistId) : null,
  ]);

  return (
    <div className="grid gap-6 rounded-xl border border-line p-4 sm:grid-cols-2">
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Your rating</h2>
        {userId ? (
          <RateControl target="artist" targetId={artistId} initialScore={myScore} />
        ) : (
          <SignInPrompt action="rate this artist" returnTo={`/artist/${mbid}`} />
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Ratings</h2>
        <RatingStatsView stats={stats} />
      </section>
    </div>
  );
}

/** Studio albums first, then EPs, then everything else (live, compilations…). */
function groupDiscography(albums: ArtistDetail["albums"]) {
  const studio = albums.filter((a) => a.type === "album" && a.secondaryTypes.length === 0);
  const eps = albums.filter((a) => a.type === "ep" && a.secondaryTypes.length === 0);
  const other = albums.filter((a) => a.secondaryTypes.length > 0 || (a.type !== "album" && a.type !== "ep"));

  return [
    { title: "Albums", albums: studio },
    { title: "EPs", albums: eps },
    { title: "Live, compilations & more", albums: other },
  ].filter((section) => section.albums.length > 0);
}

function ArtistSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy="true" aria-label="Loading artist">
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="size-28 animate-pulse rounded-full bg-surface-strong sm:size-32" />
        <div className="h-9 w-48 animate-pulse rounded bg-surface-strong" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-md bg-surface-strong" />
        ))}
      </div>
    </div>
  );
}
