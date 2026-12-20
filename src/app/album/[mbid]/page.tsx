import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { coverArtUrl, getAlbum, isMbid } from "@/lib/music/catalog";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { albumTypeLabel } from "@/components/music/labels";
import { Tracklist } from "@/components/music/tracklist";
import { WikiDescription } from "@/components/music/wiki-description";
import { getAlbumDescription } from "@/lib/music/description";
import { Big3Button } from "@/components/big3/big3-button";
import { AddToBox } from "@/components/boxes/add-to-box";
import { BoxCard } from "@/components/boxes/box-card";
import { getBoxChoices, getBoxesWithAlbum } from "@/lib/social/boxes";
import { StarIcon } from "@/components/ratings/star-icon";
import { YourTrackAverage } from "@/components/ratings/track-average";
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
import {
  countAlbumTracks,
  FAN_FAVORITES_MIN_FANS,
  getAlbumTrackRatings,
  getAlbumTracks,
  getFanFavorites,
  getUserTopTracks,
  getUserTrackRatings,
} from "@/lib/music/tracks";
import { TopTracksCard } from "@/components/ratings/top-tracks";
import { FanFavoritesCard } from "@/components/ratings/top-picks";
import { getSession } from "@/lib/session";
import { getUserAlbumListens } from "@/lib/social/diary";
import { ListenLog } from "@/components/diary/listen-log";
import { BIG3_SIZE, getBig3 } from "@/lib/social/favorites";
import { getLikedTrackIds, isAlbumLiked } from "@/lib/social/likes";
import { LikeButton } from "@/components/social/like-button";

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
          <ArtistCredit artists={album.artists} className="text-lg text-foreground" />
          {meta && <p className="text-sm text-muted">{meta}</p>}
          <Suspense fallback={<DescriptionSkeleton />}>
            <AlbumAbout albumId={album.id} mbid={album.mbid} />
          </Suspense>
          <p className="mt-2 text-xs text-muted">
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

  const [stats, reviews, myScore, myReview, trackRatings, myTrackScores, trackCount, myBig3, boxChoices, boxes, likedAlbum, fanFavorites, myListens] = await Promise.all([
    getAlbumRatingStats(albumId),
    getAlbumReviews(albumId, userId ?? null),
    userId ? getUserAlbumRating(userId, albumId) : null,
    userId ? getUserReview(userId, albumId) : null,
    getAlbumTrackRatings(albumId),
    userId ? getUserTrackRatings(userId, albumId) : null,
    countAlbumTracks(albumId),
    userId ? getBig3(userId) : [],
    userId ? getBoxChoices(userId, albumId) : [],
    getBoxesWithAlbum(albumId),
    isAlbumLiked(albumId, userId ?? null),
    getFanFavorites(albumId),
    userId ? getUserAlbumListens(userId, albumId) : [],
  ]);

  const myScores = myTrackScores ? [...myTrackScores.values()] : [];
  const myTrackAverage = myScores.length > 0 ? myScores.reduce((a, b) => a + b, 0) / myScores.length : null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,1fr)_18rem]">
      <aside className="flex flex-col gap-6 md:order-2">
        <section className="flex flex-col gap-3 rounded-xl border border-line p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Your rating</h2>
          {userId ? (
            <>
              <RateControl target="album" targetId={albumId} initialScore={myScore} />
              <LikeButton
                variant="block"
                target="album"
                id={albumId}
                likes={{ liked: likedAlbum, canLike: true, signedIn: true }}
              />
              {myTrackAverage !== null && (
                <YourTrackAverage
                  albumId={albumId}
                  average={myTrackAverage}
                  rated={myScores.length}
                  total={trackCount}
                  albumScore={myScore}
                />
              )}
              <ReviewEditor
                key={myReview ? (myReview.body ?? "") : "none"}
                albumId={albumId}
                review={myReview}
                hasRating={myScore !== null}
              />
              <ListenLog albumId={albumId} listens={myListens} />
              <Big3Button
                albumId={albumId}
                inBig3={myBig3.some((favorite) => favorite.albumId === albumId)}
                full={myBig3.length >= BIG3_SIZE}
                picks={myBig3.map(({ albumId, title, coverUrl }) => ({ albumId, title, coverUrl }))}
              />
              <AddToBox albumMbid={mbid} choices={boxChoices} />
            </>
          ) : (
            <SignInPrompt action="rate and review this album" returnTo={`/album/${mbid}`} />
          )}
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Ratings</h2>
          <RatingStatsView stats={stats} />
          {trackRatings.trackAverage !== null && (
            <p className="flex items-center justify-between gap-2 border-t border-line pt-3 text-sm">
              <span className="text-muted">Track average</span>
              <span className="flex items-center gap-1 font-semibold tabular-nums">
                <StarIcon fill={1} className="size-4" />
                {trackRatings.trackAverage.toFixed(1)}
                <span className="font-normal text-muted">
                  · {trackRatings.ratedTracks}/{trackCount} tracks
                </span>
              </span>
            </p>
          )}
        </section>
        {fanFavorites.fans >= FAN_FAVORITES_MIN_FANS && fanFavorites.songs.length > 0 && (
          <FanFavoritesCard favorites={fanFavorites} />
        )}
      </aside>

      <div className="flex flex-col gap-10 md:order-1">
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Tracks</h2>
          <Suspense fallback={<TracklistSkeleton />}>
            <AlbumTracks albumId={albumId} mbid={mbid} userId={userId ?? null} />
          </Suspense>
        </section>

        <section id="reviews" className="flex scroll-mt-20 flex-col gap-4">
          <h2 className="text-lg font-semibold">
            Reviews {reviews.length > 0 && <span className="font-normal text-muted">({reviews.length})</span>}
          </h2>
          <ReviewList reviews={reviews} signInHref={`/sign-in?next=/album/${mbid}`} />
        </section>

        {boxes.length > 0 && (
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">In boxes</h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
              {boxes.map((box) => (
                <li key={box.id}>
                  <BoxCard box={box} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

/** Tracklist. The first visit fetches it from MusicBrainz, so it streams in on its own. */
async function AlbumTracks({ albumId, mbid, userId }: { albumId: string; mbid: string; userId: string | null }) {
  let tracks;
  try {
    tracks = await getAlbumTracks(albumId, mbid);
  } catch {
    return <p className="text-sm text-muted">Couldn&apos;t load the tracklist right now. Try again later.</p>;
  }
  if (tracks.length === 0) {
    return <p className="text-sm text-muted">MusicBrainz doesn&apos;t have a tracklist for this album yet.</p>;
  }

  const [ratings, myScores, likedIds, myTop] = await Promise.all([
    getAlbumTrackRatings(albumId),
    userId ? getUserTrackRatings(userId, albumId) : null,
    getLikedTrackIds(albumId, userId),
    userId ? getUserTopTracks(userId, albumId) : null,
  ]);
  return (
    <>
      {myTop && <TopTracksCard picks={myTop} />}
      <Tracklist
        tracks={tracks}
        ratings={ratings}
        myScores={myScores}
        likedIds={likedIds}
        topRanks={myTop ? new Map(myTop.map((pick) => [pick.trackId, pick.position])) : null}
        signInHref={userId ? undefined : `/sign-in?next=/album/${mbid}`}
      />
    </>
  );
}

function TracklistSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading tracks">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-lg bg-surface" />
      ))}
    </div>
  );
}

/** Wikipedia summary. The first visit looks it up, so it streams in on its own. */
async function AlbumAbout({ albumId, mbid }: { albumId: string; mbid: string }) {
  const description = await getAlbumDescription(albumId, mbid);
  if (!description) return null;
  return (
    <div className="mt-3 text-left">
      <WikiDescription description={description} />
    </div>
  );
}

function DescriptionSkeleton() {
  return (
    <div className="mt-3 flex flex-col gap-2" aria-hidden="true">
      <div className="h-3.5 w-full animate-pulse rounded bg-surface" />
      <div className="h-3.5 w-11/12 animate-pulse rounded bg-surface" />
      <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface" />
    </div>
  );
}

function CommunitySkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[minmax(0,1fr)_18rem]" aria-busy="true" aria-label="Loading ratings">
      <div className="h-32 animate-pulse rounded-xl bg-surface md:order-2" />
      <div className="h-32 animate-pulse rounded-xl bg-surface md:order-1" />
    </div>
  );
}

function AlbumSkeleton() {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:gap-10" aria-busy="true" aria-label="Loading album">
      <div className="mx-auto aspect-square w-full max-w-xs animate-pulse rounded-md bg-surface-strong sm:mx-0 sm:w-64 md:w-72" />
      <div className="flex flex-1 flex-col items-center gap-3 sm:items-start">
        <div className="h-9 w-2/3 animate-pulse rounded bg-surface-strong" />
        <div className="h-6 w-1/3 animate-pulse rounded bg-surface-strong" />
      </div>
    </div>
  );
}
