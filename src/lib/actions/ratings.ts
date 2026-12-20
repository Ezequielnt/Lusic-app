"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { db } from "@/db";
import { albumRating, artistRating, review, trackRating } from "@/db/schema";
import { RATINGS_TAG } from "@/lib/music/discover";
import { REVIEW_MAX_LENGTH } from "@/lib/music/limits";
import { getSession } from "@/lib/session";
import { consumeLimit, TOO_FAST } from "@/lib/rate-limit";

export type ActionResult = { ok: true } | { ok: false; error: string };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidScore(score: unknown): score is number {
  return typeof score === "number" && Number.isInteger(score) && score >= 1 && score <= 10;
}

/** Server Actions are public endpoints: always re-check the session and inputs. */
async function requireUserId() {
  const session = await getSession();
  return session?.user.id ?? null;
}

const notSignedIn: ActionResult = { ok: false, error: "You need to sign in first." };
const invalidInput: ActionResult = { ok: false, error: "Invalid request." };
const failed: ActionResult = { ok: false, error: "Something went wrong. Please try again." };

/** Sets the current user's rating of an album (1–10), or removes it when `score` is null. */
export async function rateAlbum(albumId: string, score: number | null): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("rate", userId))) return { ok: false, error: TOO_FAST };
  if (!UUID_PATTERN.test(albumId) || (score !== null && !isValidScore(score))) return invalidInput;

  try {
    if (score === null) {
      await db.transaction(async (tx) => {
        await tx
          .delete(albumRating)
          .where(and(eq(albumRating.userId, userId), eq(albumRating.albumId, albumId)));
        // A rating-only review has nothing left to show without the rating.
        await tx
          .delete(review)
          .where(and(eq(review.userId, userId), eq(review.albumId, albumId), isNull(review.body)));
      });
    } else {
      await db
        .insert(albumRating)
        .values({ userId, albumId, score })
        .onConflictDoUpdate({
          target: [albumRating.userId, albumRating.albumId],
          set: { score, updatedAt: sql`now()` },
        });
    }
  } catch {
    return failed;
  }
  updateTag(RATINGS_TAG); // home page rankings
  refresh();
  return { ok: true };
}

/** Sets the current user's rating of an artist (1–10), or removes it when `score` is null. */
export async function rateArtist(artistId: string, score: number | null): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("rate", userId))) return { ok: false, error: TOO_FAST };
  if (!UUID_PATTERN.test(artistId) || (score !== null && !isValidScore(score))) return invalidInput;

  try {
    if (score === null) {
      await db
        .delete(artistRating)
        .where(and(eq(artistRating.userId, userId), eq(artistRating.artistId, artistId)));
    } else {
      await db
        .insert(artistRating)
        .values({ userId, artistId, score })
        .onConflictDoUpdate({
          target: [artistRating.userId, artistRating.artistId],
          set: { score, updatedAt: sql`now()` },
        });
    }
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

/** Sets the current user's rating of a track (1–10), or removes it when `score` is null. */
export async function rateTrack(trackId: string, score: number | null): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("rate", userId))) return { ok: false, error: TOO_FAST };
  if (!UUID_PATTERN.test(trackId) || (score !== null && !isValidScore(score))) return invalidInput;

  try {
    if (score === null) {
      await db
        .delete(trackRating)
        .where(and(eq(trackRating.userId, userId), eq(trackRating.trackId, trackId)));
    } else {
      await db
        .insert(trackRating)
        .values({ userId, trackId, score })
        .onConflictDoUpdate({
          target: [trackRating.userId, trackRating.trackId],
          set: { score, updatedAt: sql`now()` },
        });
    }
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

/**
 * Creates or updates the current user's review of an album. An empty body posts a
 * rating-only review, which needs the album to be rated first.
 */
export async function saveReview(albumId: string, body: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("review", userId))) return { ok: false, error: TOO_FAST };
  if (!UUID_PATTERN.test(albumId) || typeof body !== "string") return invalidInput;

  const text = body.trim() || null;
  if (text && text.length > REVIEW_MAX_LENGTH) {
    return { ok: false, error: `Reviews can be up to ${REVIEW_MAX_LENGTH} characters.` };
  }

  try {
    if (!text) {
      const rating = await db.query.albumRating.findFirst({
        where: and(eq(albumRating.userId, userId), eq(albumRating.albumId, albumId)),
        columns: { score: true },
      });
      if (!rating) return { ok: false, error: "Rate the album or write something first." };
    }
    await db
      .insert(review)
      .values({ userId, albumId, body: text })
      .onConflictDoUpdate({
        target: [review.userId, review.albumId],
        set: { body: text, updatedAt: sql`now()` },
      });
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

/** Deletes the current user's review of an album. */
export async function deleteReview(albumId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("review", userId))) return { ok: false, error: TOO_FAST };
  if (!UUID_PATTERN.test(albumId)) return invalidInput;

  try {
    await db.delete(review).where(and(eq(review.userId, userId), eq(review.albumId, albumId)));
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}
