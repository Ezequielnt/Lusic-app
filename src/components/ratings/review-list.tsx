import type { ReviewWithAuthor } from "@/lib/music/ratings";
import { LikeButton, LikedMark } from "@/components/social/like-button";
import { UserAvatar } from "@/components/social/user-avatar";
import { UserLink } from "@/components/social/user-link";
import { Stars } from "./stars";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
const EDIT_GRACE_MS = 60_000;

export function ReviewList({ reviews, signInHref }: { reviews: ReviewWithAuthor[]; signInHref?: string }) {
  if (reviews.length === 0) {
    return <p className="text-sm text-muted">No reviews yet.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-line">
      {reviews.map((review) => {
        const edited = review.updatedAt.getTime() - review.createdAt.getTime() > EDIT_GRACE_MS;
        return (
          <li key={review.id} className="flex flex-col gap-2 py-4 first:pt-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <UserAvatar name={review.author.name} image={review.author.image} px={24} className="size-6 text-[10px]" />
              <UserLink user={review.author} />
              {review.author.username && <span className="text-muted">@{review.author.username}</span>}
              {review.score !== null && <Stars score={review.score} className="size-3.5" />}
              {review.authorLikedAlbum && <LikedMark />}
            </div>
            {review.body && (
              <p className="whitespace-pre-line break-words leading-relaxed text-foreground">{review.body}</p>
            )}
            <div className="flex items-center gap-4">
              <time dateTime={review.createdAt.toISOString()} className="text-xs text-muted">
                {dateFormat.format(review.createdAt)}
                {edited && " · edited"}
              </time>
              {review.likes && <LikeButton target="review" id={review.id} likes={review.likes} signInHref={signInHref} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
