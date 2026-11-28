import Link from "next/link";
import type { Activity } from "@/lib/social/profiles";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { Stars } from "@/components/ratings/stars";
import { RelativeTime } from "./relative-time";
import { UserLink } from "./user-link";

export function ActivityList({
  items,
  showUser = true,
  empty = "Nothing here yet.",
}: {
  items: Activity[];
  showUser?: boolean;
  empty?: string;
}) {
  if (items.length === 0) return <p className="py-6 text-sm text-zinc-500">{empty}</p>;

  return (
    <ul className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
      {items.map((item) => (
        <li
          key={item.kind === "review" ? `review:${item.reviewId}` : `rating:${item.user.id}:${item.album.mbid}`}
          className="flex gap-3 py-4 first:pt-0 sm:gap-4"
        >
          <Link href={`/album/${item.album.mbid}`} className="w-16 shrink-0 sm:w-20">
            <Cover src={item.album.coverUrl} alt={`Cover of ${item.album.title}`} size={250} />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {showUser && (
                <>
                  <UserLink user={item.user} className="font-medium text-foreground" />{" "}
                </>
              )}
              {item.kind === "review" ? (showUser ? "reviewed" : "Reviewed") : showUser ? "rated" : "Rated"}
            </p>
            <div className="min-w-0">
              <Link
                href={`/album/${item.album.mbid}`}
                className="font-medium leading-snug hover:underline underline-offset-4"
              >
                {item.album.title}
              </Link>
              {item.album.year && <span className="text-sm text-zinc-500"> {item.album.year}</span>}
              <ArtistCredit artists={item.album.artists} className="block truncate text-sm text-zinc-500" />
            </div>
            <div className="flex items-center gap-2">
              {item.score !== null && <Stars score={item.score} className="size-3.5" />}
              <RelativeTime date={item.at} />
            </div>
            {item.kind === "review" && (
              <p className="mt-1 line-clamp-6 whitespace-pre-line break-words text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                {item.body}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
