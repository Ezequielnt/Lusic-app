import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getBox, getBoxComments, isBoxLiked, type BoxComment } from "@/lib/social/boxes";
import { BoxCommentForm, DeleteCommentButton } from "@/components/boxes/box-comments";
import { UserAvatar } from "@/components/social/user-avatar";
import { getSession } from "@/lib/session";
import { getAlbumAverages, getUserAlbumRatings } from "@/lib/music/ratings";
import { StarIcon } from "@/components/ratings/star-icon";
import { Stars } from "@/components/ratings/stars";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { likesLabel } from "@/components/boxes/box-card";
import { LikeButton } from "@/components/social/like-button";
import { RelativeTime } from "@/components/social/relative-time";
import { UserLink } from "@/components/social/user-link";

export async function generateMetadata({ params }: PageProps<"/box/[id]">): Promise<Metadata> {
  const { id } = await params;
  const box = await getBox(id);
  if (!box) return { title: "Box" };
  return { title: `${box.title}, a box by ${box.author.name}`, description: box.description ?? undefined };
}

export default function BoxPage({ params }: PageProps<"/box/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        {params.then(({ id }) => (
          <BoxView id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function BoxView({ id }: { id: string }) {
  const [box, session] = await Promise.all([getBox(id), getSession()]);
  if (!box) notFound();
  const viewerId = session?.user.id ?? null;
  const isOwner = viewerId === box.author.id;
  const albumIds = box.albums.map((album) => album.albumId);
  const [liked, averages, myScores, comments] = await Promise.all([
    isBoxLiked(box.id, viewerId),
    getAlbumAverages(albumIds),
    viewerId ? getUserAlbumRatings(viewerId, albumIds) : null,
    getBoxComments(box.id),
  ]);

  return (
    <>
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-muted">
          {box.ranked ? "Ranked box" : "Box"}
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{box.title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
          <span>
            by <UserLink user={box.author} className="font-medium text-foreground" />
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {box.albums.length} album{box.albums.length === 1 ? "" : "s"}
          </span>
          <span aria-hidden="true">·</span>
          <span>{likesLabel(box.likeCount)}</span>
          <span aria-hidden="true">·</span>
          <span>
            updated <RelativeTime date={box.updatedAt} className="" />
          </span>
        </p>
        {box.description && (
          <p className="max-w-2xl whitespace-pre-line break-words leading-relaxed">{box.description}</p>
        )}
        {!isOwner && viewerId && (
          <div className="w-32">
            <LikeButton
              target="box"
              id={box.id}
              label={box.title}
              variant="block"
              likes={{ liked, canLike: viewerId !== null, signedIn: viewerId !== null }}
            />
          </div>
        )}
        {isOwner && (
          <Link
            href={`/box/${box.id}/edit`}
            className="inline-flex h-9 w-fit items-center rounded-lg border border-line-strong px-4 text-sm font-medium hover:bg-surface"
          >
            Edit box
          </Link>
        )}
      </header>

      {box.albums.length === 0 ? (
        <p className="rounded-xl border border-line p-6 text-center text-muted">This box is empty.</p>
      ) : (
        <ol className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-5">
          {box.albums.map((album) => (
            <li key={album.albumId} className="group flex min-w-0 flex-col gap-2">
              <Link href={`/album/${album.mbid}`} className="relative block">
                <Cover src={album.coverUrl} alt={`Cover of ${album.title}`} size={250} className="transition group-hover:opacity-90" />
                {box.ranked && (
                  <span className="absolute top-1.5 left-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-background/85 px-1.5 font-display text-xs font-bold tabular-nums shadow-sm backdrop-blur">
                    {album.position}
                  </span>
                )}
              </Link>
              <div className="min-w-0">
                <Link href={`/album/${album.mbid}`} className="line-clamp-2 text-sm font-medium leading-snug underline-offset-4 hover:underline">
                  {album.title}
                </Link>
                <ArtistCredit artists={album.artists} className="line-clamp-1 text-xs text-muted" />
                <AlbumScores community={averages.get(album.albumId)} mine={myScores ? (myScores.get(album.albumId) ?? null) : undefined} />
              </div>
            </li>
          ))}
        </ol>
      )}

      <Comments boxId={box.id} comments={comments} viewerId={viewerId} ownerId={box.author.id} />
    </>
  );
}

/**
 * The community average under each album and, for signed-in viewers, their own
 * rating or "Not rated". `mine` is undefined when signed out.
 */
function AlbumScores({
  community,
  mine,
}: {
  community?: { average: number; count: number };
  mine?: number | null;
}) {
  return (
    <div className="mt-1 flex flex-col gap-0.5 text-xs text-muted">
      {community ? (
        <p className="flex items-center gap-1" title={`Average from ${community.count} rating${community.count === 1 ? "" : "s"}`}>
          <StarIcon fill={1} className="size-3.5" />
          <span className="font-medium text-foreground tabular-nums">{community.average.toFixed(1)}</span>
          <span>
            · {community.count} rating{community.count === 1 ? "" : "s"}
          </span>
        </p>
      ) : (
        <p>No ratings yet</p>
      )}
      {mine !== undefined &&
        (mine === null ? (
          <p className="italic">Not rated</p>
        ) : (
          <p className="flex items-center gap-1.5">
            <span>You</span>
            <Stars score={mine} className="size-3" />
          </p>
        ))}
    </div>
  );
}

function Comments({
  boxId,
  comments,
  viewerId,
  ownerId,
}: {
  boxId: string;
  comments: BoxComment[];
  viewerId: string | null;
  ownerId: string;
}) {
  return (
    <section id="comments" className="flex max-w-2xl scroll-mt-20 flex-col gap-4 border-t border-line pt-6">
      <h2 className="text-lg font-semibold">
        Comments {comments.length > 0 && <span className="font-normal text-muted">({comments.length})</span>}
      </h2>
      {comments.length === 0 ? (
        <p className="text-sm text-muted">No comments yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {comments.map((comment) => (
            <li key={comment.id} className="flex gap-3 py-3 first:pt-0">
              <UserAvatar name={comment.author.name} className="size-8 text-xs" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm">
                  <UserLink user={comment.author} className="font-medium" />
                  {comment.author.id === ownerId && <span className="text-xs text-accent">author</span>}
                  <RelativeTime date={comment.createdAt} />
                </p>
                <p className="whitespace-pre-line break-words text-sm leading-relaxed">{comment.body}</p>
                {(viewerId === comment.author.id || viewerId === ownerId) && (
                  <div>
                    <DeleteCommentButton commentId={comment.id} />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <BoxCommentForm boxId={boxId} signedIn={viewerId !== null} />
    </section>
  );
}
