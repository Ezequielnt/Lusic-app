import Link from "next/link";
import type { Activity } from "@/lib/social/profiles";
import type { BoxActivity, FeedItem } from "@/lib/social/feed";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { Stars } from "@/components/ratings/stars";
import { LikeButton, LikedMark } from "./like-button";
import { RelativeTime } from "./relative-time";
import { UserLink } from "./user-link";

function itemKey(item: FeedItem) {
  if (item.kind === "box") return `box:${item.box.id}`;
  if (item.kind === "review") return `review:${item.reviewId}`;
  return `rating:${item.user.id}:${item.album.mbid}`;
}

export function ActivityList({
  items,
  showUser = true,
  empty = "Nothing here yet.",
  signInHref,
}: {
  items: FeedItem[];
  showUser?: boolean;
  empty?: string;
  /** Where the like button sends signed-out visitors. */
  signInHref?: string;
}) {
  if (items.length === 0) return <p className="py-6 text-sm text-muted">{empty}</p>;

  return (
    <ul className="flex flex-col divide-y divide-line">
      {items.map((item) => (
        <li key={itemKey(item)} className="flex gap-3 py-4 first:pt-0 sm:gap-4">
          {item.kind === "box" ? (
            <BoxItem item={item} showUser={showUser} />
          ) : (
            <AlbumItem item={item} showUser={showUser} signInHref={signInHref} />
          )}
        </li>
      ))}
    </ul>
  );
}

function AlbumItem({ item, showUser, signInHref }: { item: Activity; showUser: boolean; signInHref?: string }) {
  const written = item.kind === "review" && item.body;
  return (
    <>
      <Link href={`/album/${item.album.mbid}`} className="w-16 shrink-0 sm:w-20">
        <Cover src={item.album.coverUrl} alt={`Cover of ${item.album.title}`} size={250} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm text-muted">
          {showUser && (
            <>
              <UserLink user={item.user} className="font-medium text-foreground" />{" "}
            </>
          )}
          {written ? (
            <Link href={`/review/${item.reviewId}`} className="underline-offset-4 hover:text-foreground hover:underline">
              {showUser ? "reviewed" : "Reviewed"}
            </Link>
          ) : showUser ? (
            "rated"
          ) : (
            "Rated"
          )}
        </p>
        <div className="min-w-0">
          <Link href={`/album/${item.album.mbid}`} className="font-medium leading-snug hover:underline underline-offset-4">
            {item.album.title}
          </Link>
          {item.album.year && <span className="text-sm text-muted"> {item.album.year}</span>}
          <ArtistCredit artists={item.album.artists} className="block truncate text-sm text-muted" />
        </div>
        <div className="flex items-center gap-2">
          {item.score !== null && <Stars score={item.score} className="size-3.5" />}
          {item.likedAlbum && <LikedMark />}
          <RelativeTime date={item.at} />
        </div>
        {item.kind === "review" && item.body && (
          <Link
            href={`/review/${item.reviewId}`}
            className="mt-1 -mx-2 rounded-lg px-2 py-1 transition hover:bg-surface"
            aria-label={`Read ${item.user.name}'s review of ${item.album.title}`}
          >
            <p className="line-clamp-6 whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
              {item.body}
            </p>
          </Link>
        )}
        {item.kind === "review" && item.likes && (
          <div className="mt-1">
            <LikeButton target="review" id={item.reviewId} likes={item.likes} signInHref={signInHref} />
          </div>
        )}
      </div>
    </>
  );
}

function BoxItem({ item, showUser }: { item: BoxActivity; showUser: boolean }) {
  const { box } = item;
  const [first, ...rest] = box.covers;
  return (
    <>
      <Link href={`/box/${box.id}`} className="w-16 shrink-0 sm:w-20">
        {first ? (
          <Cover src={first.url} alt={`Cover of ${first.title}`} size={250} />
        ) : (
          <div className="aspect-square rounded-md bg-surface-strong" />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm text-muted">
          {showUser && (
            <>
              <UserLink user={item.user} className="font-medium text-foreground" />{" "}
            </>
          )}
          {showUser ? "made a box" : "Made a box"}
        </p>
        <div className="min-w-0">
          <Link href={`/box/${box.id}`} className="font-medium leading-snug hover:underline underline-offset-4">
            {box.title}
          </Link>
          <span className="block text-sm text-muted">
            {box.ranked ? "Ranked · " : ""}
            {box.albumCount} album{box.albumCount === 1 ? "" : "s"}
          </span>
        </div>
        <RelativeTime date={item.at} />
        {box.description && (
          <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-sm leading-relaxed text-foreground">
            {box.description}
          </p>
        )}
        {rest.length > 0 && (
          <Link href={`/box/${box.id}`} className="mt-1 flex gap-1.5" aria-label={`Open ${box.title}`}>
            {rest.map((cover) => (
              <div key={cover.mbid} className="w-10 shrink-0 sm:w-12">
                <Cover src={cover.url} alt="" size={250} className="rounded-sm" />
              </div>
            ))}
          </Link>
        )}
      </div>
    </>
  );
}
