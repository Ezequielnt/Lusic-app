import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { getReviewLikeStates } from "@/lib/social/likes";
import { getTopTrackPicks } from "@/lib/music/tracks";
import { getReview } from "@/lib/social/reviews";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { Stars } from "@/components/ratings/stars";
import { TopPicksLine } from "@/components/ratings/top-picks";
import { LikeButton, LikedMark } from "@/components/social/like-button";
import { UserAvatar } from "@/components/social/user-avatar";
import { UserLink } from "@/components/social/user-link";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long" });

export async function generateMetadata({ params }: PageProps<"/review/[id]">): Promise<Metadata> {
  const { id } = await params;
  const review = await getReview(id);
  if (!review) return { title: "Review" };
  return {
    title: `${review.user.name}'s review of ${review.album.title}`,
    description: review.body?.slice(0, 160) ?? undefined,
  };
}

export default function ReviewPage({ params }: PageProps<"/review/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-surface" />}>
        {params.then(({ id }) => (
          <ReviewView id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function ReviewView({ id }: { id: string }) {
  const [review, session] = await Promise.all([getReview(id), getSession()]);
  if (!review) notFound();
  const viewerId = session?.user.id ?? null;
  const isAuthor = viewerId === review.user.id;
  const [likeStates, picks] = await Promise.all([
    review.body ? getReviewLikeStates(new Map([[review.reviewId, review.user.id]]), viewerId) : null,
    getTopTrackPicks(review.albumId, [review.user.id]),
  ]);
  const likes = likeStates?.get(review.reviewId);
  const albumHref = `/album/${review.album.mbid}`;

  return (
    <article className="flex flex-col gap-6">
      <header className="flex gap-4">
        <Link href={albumHref} className="w-24 shrink-0 sm:w-32">
          <Cover src={review.album.coverUrl} alt={`Cover of ${review.album.title}`} size={250} className="shadow-sm" />
        </Link>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <UserAvatar name={review.user.name} className="size-6 text-[10px]" />
            <span>
              Review by <UserLink user={review.user} className="font-medium text-foreground" />
            </span>
          </div>
          <h1 className="text-2xl font-semibold leading-tight tracking-tight text-balance sm:text-3xl">
            <Link href={albumHref} className="underline-offset-4 hover:underline">
              {review.album.title}
            </Link>
            {review.album.year && <span className="text-lg font-normal text-muted"> {review.album.year}</span>}
          </h1>
          <ArtistCredit artists={review.album.artists} className="text-sm text-muted" />
          <div className="mt-1 flex items-center gap-2">
            {review.score !== null && <Stars score={review.score} className="size-4" />}
            {review.likedAlbum && <LikedMark />}
          </div>
        </div>
      </header>

      {review.body ? (
        <p className="whitespace-pre-line break-words text-lg leading-relaxed">{review.body}</p>
      ) : (
        <p className="text-muted">Rated without a written review.</p>
      )}

      <TopPicksLine titles={picks.get(review.user.id) ?? []} />

      <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-sm text-muted">
        <time dateTime={review.at.toISOString()}>
          {dateFormat.format(review.at)}
          {review.edited && " · edited"}
        </time>
        {likes && <LikeButton target="review" id={review.reviewId} likes={likes} signInHref={`/sign-in?next=/review/${id}`} />}
        <Link href={`${albumHref}#reviews`} className="ml-auto underline-offset-4 hover:text-foreground hover:underline">
          {isAuthor ? "Edit on the album page" : "All reviews of this album"}
        </Link>
      </footer>
    </article>
  );
}
