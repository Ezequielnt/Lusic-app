import "server-only";
import { and, desc, eq, gt, ne, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { album, box, boxComment, boxLike, follow, review, reviewLike, user } from "@/db/schema";
import type { PublicUser } from "./profiles";

/**
 * Notifications are not stored: they are read straight from follows, likes and
 * comments aimed at the user, so undoing a like or deleting a comment also removes
 * its notification. Only the time the user last opened them is stored
 * (user.notifications_seen_at), which decides what counts as unread.
 */
export type Notification =
  | { kind: "follow"; at: Date; actor: PublicUser }
  | { kind: "review_like"; at: Date; actor: PublicUser; reviewId: string; album: { mbid: string; title: string } }
  | { kind: "box_like"; at: Date; actor: PublicUser; box: { id: string; title: string } }
  | {
      kind: "box_comment";
      at: Date;
      actor: PublicUser;
      box: { id: string; title: string };
      excerpt: string;
    };

const actorColumns = { actorId: user.id, actorName: user.name, actorUsername: user.username };
const toActor = (row: { actorId: string; actorName: string; actorUsername: string | null }): PublicUser => ({
  id: row.actorId,
  name: row.actorName,
  username: row.actorUsername,
});

/** The user's most recent notifications, newest first. */
export async function getNotifications(userId: string, limit = 50): Promise<Notification[]> {
  const [follows, reviewLikes, boxLikes, comments] = await Promise.all([
    db
      .select({ at: follow.createdAt, ...actorColumns })
      .from(follow)
      .innerJoin(user, eq(user.id, follow.followerId))
      .where(eq(follow.followingId, userId))
      .orderBy(desc(follow.createdAt))
      .limit(limit),
    db
      .select({ at: reviewLike.createdAt, reviewId: review.id, mbid: album.mbid, title: album.title, ...actorColumns })
      .from(reviewLike)
      .innerJoin(review, eq(review.id, reviewLike.reviewId))
      .innerJoin(album, eq(album.id, review.albumId))
      .innerJoin(user, eq(user.id, reviewLike.userId))
      .where(eq(review.userId, userId))
      .orderBy(desc(reviewLike.createdAt))
      .limit(limit),
    db
      .select({ at: boxLike.createdAt, boxId: box.id, title: box.title, ...actorColumns })
      .from(boxLike)
      .innerJoin(box, eq(box.id, boxLike.boxId))
      .innerJoin(user, eq(user.id, boxLike.userId))
      .where(eq(box.userId, userId))
      .orderBy(desc(boxLike.createdAt))
      .limit(limit),
    db
      .select({
        at: boxComment.createdAt,
        boxId: box.id,
        title: box.title,
        excerpt: sql<string>`left(${boxComment.body}, 140)`,
        ...actorColumns,
      })
      .from(boxComment)
      .innerJoin(box, eq(box.id, boxComment.boxId))
      .innerJoin(user, eq(user.id, boxComment.userId))
      .where(and(eq(box.userId, userId), ne(boxComment.userId, userId)))
      .orderBy(desc(boxComment.createdAt))
      .limit(limit),
  ]);

  const items: Notification[] = [
    ...follows.map((row) => ({ kind: "follow" as const, at: row.at, actor: toActor(row) })),
    ...reviewLikes.map((row) => ({
      kind: "review_like" as const,
      at: row.at,
      actor: toActor(row),
      reviewId: row.reviewId,
      album: { mbid: row.mbid, title: row.title },
    })),
    ...boxLikes.map((row) => ({
      kind: "box_like" as const,
      at: row.at,
      actor: toActor(row),
      box: { id: row.boxId, title: row.title },
    })),
    ...comments.map((row) => ({
      kind: "box_comment" as const,
      at: row.at,
      actor: toActor(row),
      box: { id: row.boxId, title: row.title },
      excerpt: row.excerpt,
    })),
  ];
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}

/** When the user last opened their notifications (null if never). */
export async function getNotificationsSeenAt(userId: string): Promise<Date | null> {
  const row = await db.query.user.findFirst({ where: eq(user.id, userId), columns: { notificationsSeenAt: true } });
  return row?.notificationsSeenAt ?? null;
}

/** Number of unread notifications, counted up to `cap` (the badge shows "9+"). */
export async function countUnreadNotifications(userId: string, cap = 10): Promise<number> {
  const seenAt = await getNotificationsSeenAt(userId);
  const after = (column: Parameters<typeof gt>[0]): SQL | undefined => (seenAt ? gt(column, seenAt) : undefined);

  const counts = await Promise.all([
    db
      .select({ id: follow.followerId })
      .from(follow)
      .where(and(eq(follow.followingId, userId), after(follow.createdAt)))
      .limit(cap),
    db
      .select({ id: reviewLike.userId })
      .from(reviewLike)
      .innerJoin(review, eq(review.id, reviewLike.reviewId))
      .where(and(eq(review.userId, userId), after(reviewLike.createdAt)))
      .limit(cap),
    db
      .select({ id: boxLike.userId })
      .from(boxLike)
      .innerJoin(box, eq(box.id, boxLike.boxId))
      .where(and(eq(box.userId, userId), after(boxLike.createdAt)))
      .limit(cap),
    db
      .select({ id: boxComment.id })
      .from(boxComment)
      .innerJoin(box, eq(box.id, boxComment.boxId))
      .where(and(eq(box.userId, userId), ne(boxComment.userId, userId), after(boxComment.createdAt)))
      .limit(cap),
  ]);
  return Math.min(cap, counts.reduce((sum, rows) => sum + rows.length, 0));
}
