import type { ReviewWithAuthor } from "@/lib/music/ratings";
import { UserLink } from "@/components/social/user-link";
import { Stars } from "./stars";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
const EDIT_GRACE_MS = 60_000;

export function ReviewList({ reviews }: { reviews: ReviewWithAuthor[] }) {
  if (reviews.length === 0) {
    return <p className="text-sm text-zinc-500">No reviews yet.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
      {reviews.map((review) => {
        const edited = review.updatedAt.getTime() - review.createdAt.getTime() > EDIT_GRACE_MS;
        return (
          <li key={review.id} className="flex flex-col gap-2 py-4 first:pt-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <UserLink user={review.author} />
              {review.author.username && <span className="text-zinc-500">@{review.author.username}</span>}
              {review.score !== null && <Stars score={review.score} className="size-3.5" />}
            </div>
            <p className="whitespace-pre-line break-words leading-relaxed text-zinc-800 dark:text-zinc-200">
              {review.body}
            </p>
            <time dateTime={review.createdAt.toISOString()} className="text-xs text-zinc-500">
              {dateFormat.format(review.createdAt)}
              {edited && " · edited"}
            </time>
          </li>
        );
      })}
    </ul>
  );
}
