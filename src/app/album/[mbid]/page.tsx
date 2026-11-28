import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { coverArtUrl, getAlbum, isMbid } from "@/lib/music/catalog";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { albumTypeLabel } from "@/components/music/labels";
import { RateControl } from "@/components/ratings/rate-control";
import { RatingStatsView } from "@/components/ratings/rating-stats";
import { ReviewEditor } from "@/components/ratings/review-editor";
import { ReviewList } from "@/components/ratings/review-list";
import { SignInPrompt } from "@/components/ratings/sign-in-prompt";
import {
  getAlbumRatingStats,
  getAlbumReviews,
  getUserAlbumRating,
  getUserReview,
} from "@/lib/music/ratings";
import { getSession } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/album/[mbid]">): Promise<Metadata> {
  const { mbid } = await params;
  const album = isMbid(mbid) ? await getAlbum(mbid).catch(() => null) : null;
  if (!album) return { title: "Album" };
  const artists = album.artists.map((a) => a.name + a.joinPhrase).join("");
  return { title: `${album.title} by ${artists}` };
}

export default function AlbumPage({ params }: PageProps<"/album/[mbid]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <Suspense fallback={<AlbumSkeleton />}>
        {params.then(({ mbid }) => (
          <AlbumView mbid={mbid} />
        ))}
      </Suspense>
    </main>
  );
}

async function AlbumView({ mbid }: { mbid: string }) {
  if (!isMbid(mbid)) notFound();
  const album = await getAlbum(mbid);
  if (!album) notFound();

  const meta = [albumTypeLabel(album.type, album.secondaryTypes), album.firstReleaseDate]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-10">
      <article className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-10">
        <Cover
          src={coverArtUrl(album.mbid, 500)}
          alt={`Cover of ${album.title}`}
          size={500}
          priority
          className="mx-auto w-full max-w-xs shadow-sm sm:mx-0 sm:w-64 sm:shrink-0 md:w-72"
        />
        <div className="flex min-w-0 flex-col gap-3 text-center sm:text-left">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{album.title}</h1>
          <ArtistCredit artists={album.artists} className="text-lg text-zinc-700 dark:text-zinc-300" />
          {meta && <p className="text-sm text-zinc-500">{meta}</p>}
          <p className="mt-4 text-xs text-zinc-500">
            Data from{" "}
            <a
              href={`https://musicbrainz.org/release-group/${album.mbid}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-foreground"
            >
              MusicBrainz
            </a>
            . Cover from the Cover Art Archive.
          </p>
        </div>
      </article>
      <Suspense fallback={<CommunitySkeleton />}>
        <AlbumCommunity albumId={album.id} mbid={album.mbid} />
      </Suspense>
    </div>
  );
}

/** Ratings and reviews. Reads the session, so it streams in separately. */
async function AlbumCommunity({ albumId, mbid }: { albumId: string; mbid: string }) {
  const session = await getSession();
  const userId = session?.user.id;

  const [stats, reviews, myScore, myReview] = await Promise.all([
    getAlbumRatingStats(albumId),
    getAlbumReviews(albumId),
    userId ? getUserAlbumRating(userId, albumId) : null,
    userId ? getUserReview(userId, albumId) : null,
  ]);

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_18rem]">
      <aside className="flex flex-col gap-6 md:order-2">
        <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Your rating</h2>
          {userId ? (
            <>
              <RateControl target="album" targetId={albumId} initialScore={myScore} />
              <ReviewEditor key={myReview ?? ""} albumId={albumId} initialBody={myReview} />
            </>
          ) : (
            <SignInPrompt action="rate and review this album" returnTo={`/album/${mbid}`} />
          )}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Ratings</h2>
          <RatingStatsView stats={stats} />
        </section>
      </aside>

      <section className="flex flex-col gap-4 md:order-1">
        <h2 className="text-lg font-semibold">
          Reviews {reviews.length > 0 && <span className="font-normal text-zinc-500">({reviews.length})</span>}
        </h2>
        <ReviewList reviews={reviews} />
      </section>
    </div>
  );
}

function CommunitySkeleton() {
  return (
    <div className="grid gap-10 md:grid-cols-[1fr_18rem]" aria-busy="true" aria-label="Loading ratings">
      <div className="h-32 animate-pulse rounded-xl bg-zinc-100 md:order-2 dark:bg-zinc-900" />
      <div className="h-32 animate-pulse rounded-xl bg-zinc-100 md:order-1 dark:bg-zinc-900" />
    </div>
  );
}

function AlbumSkeleton() {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:gap-10" aria-busy="true" aria-label="Loading album">
      <div className="mx-auto aspect-square w-full max-w-xs animate-pulse rounded-md bg-zinc-200 sm:mx-0 sm:w-64 md:w-72 dark:bg-zinc-800" />
      <div className="flex flex-1 flex-col items-center gap-3 sm:items-start">
        <div className="h-9 w-2/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-6 w-1/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
}
