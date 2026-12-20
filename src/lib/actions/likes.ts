"use server";

import { and, eq, isNotNull, ne, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { db } from "@/db";
import { albumLike, box, boxLike, review, reviewLike, trackLike } from "@/db/schema";
import { RATINGS_TAG } from "@/lib/music/discover";
import { getSession } from "@/lib/session";
import type { ActionResult } from "./ratings";
import { consumeLimit, TOO_FAST } from "@/lib/rate-limit";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type LikeTarget = "review" | "album" | "track" | "box";

/** Likes (`liked: true`) or unlikes a review, an album, a song or a box. */
export async function setLiked(target: LikeTarget, id: string, liked: boolean): Promise<ActionResult> {
  const session = await getSession();
  const userId = session?.user.id;
  if (!userId) return { ok: false, error: "You need to sign in first." };
  if (!(await consumeLimit("like", userId))) return { ok: false, error: TOO_FAST };
  if (
    !["review", "album", "track", "box"].includes(target) ||
    typeof id !== "string" ||
    !UUID_PATTERN.test(id) ||
    typeof liked !== "boolean"
  ) {
    return { ok: false, error: "Invalid request." };
  }

  try {
    if (target === "review") {
      if (liked) {
        // Only written reviews by other people can be liked.
        await db
          .insert(reviewLike)
          .select(
            db
              .select({ userId: sql`${userId}`.as("user_id"), reviewId: review.id, createdAt: sql`now()`.as("created_at") })
              .from(review)
              .where(and(eq(review.id, id), ne(review.userId, userId), isNotNull(review.body))),
          )
          .onConflictDoNothing();
      } else {
        await db.delete(reviewLike).where(and(eq(reviewLike.userId, userId), eq(reviewLike.reviewId, id)));
      }
    } else if (target === "album") {
      if (liked) await db.insert(albumLike).values({ userId, albumId: id }).onConflictDoNothing();
      else await db.delete(albumLike).where(and(eq(albumLike.userId, userId), eq(albumLike.albumId, id)));
      updateTag(RATINGS_TAG); // album likes feed the weekly popular reviews
    } else if (target === "box") {
      if (liked) {
        // Only other people's boxes can be liked.
        await db
          .insert(boxLike)
          .select(
            db
              .select({ userId: sql`${userId}`.as("user_id"), boxId: box.id, createdAt: sql`now()`.as("created_at") })
              .from(box)
              .where(and(eq(box.id, id), ne(box.userId, userId))),
          )
          .onConflictDoNothing();
      } else {
        await db.delete(boxLike).where(and(eq(boxLike.userId, userId), eq(boxLike.boxId, id)));
      }
    } else {
      if (liked) await db.insert(trackLike).values({ userId, trackId: id }).onConflictDoNothing();
      else await db.delete(trackLike).where(and(eq(trackLike.userId, userId), eq(trackLike.trackId, id)));
    }
  } catch {
    // Also covers ids that don't exist (foreign key violation).
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  refresh();
  return { ok: true };
}
