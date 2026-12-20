import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { albumRating, artistRating, review, user } from "@/db/schema";
import { likesAlbumSql } from "@/lib/social/like-sql";
import { getReviewLikeStates, type LikeState } from "@/lib/social/likes";
import { getTopTrackPicks } from "./tracks";

// Scores are integers from 1 to 10 (half stars): 7 = 3.5 stars.

export type RatingStats = {
  count: number;
  /** Average in stars (0.5–5), or null when there are no ratings. */
  average: number | null;
  /** distribution[i] = number of ratings with score i + 1. */
  distribution: number[];
};

function toStats(rows: { score: number; count: number }[]): RatingStats {
  const distribution = Array.from({ length: 10 }, () => 0);
  let count = 0;
  let total = 0;
  for (const row of rows) {
    distribution[row.score - 1] = row.count;
    count += row.count;
    total += row.score * row.count;
  }
  return { count, average: count > 0 ? total / count / 2 : null, distribution };
}

export async function getAlbumRatingStats(albumId: string) {
  const rows = await db
    .select({ score: albumRating.score, count: sql<number>`count(*)::int` })
    .from(albumRating)
    .where(eq(albumRating.albumId, albumId))
    .groupBy(albumRating.score);
  return toStats(rows);
}

export async function getArtistRatingStats(artistId: string) {
  const rows = await db
    .select({ score: artistRating.score, count: sql<number>`count(*)::int` })
    .from(artistRating)
    .where(eq(artistRating.artistId, artistId))
    .groupBy(artistRating.score);
  return toStats(rows);
}

export async function getUserAlbumRating(userId: string, albumId: string) {
  const row = await db.query.albumRating.findFirst({
    where: and(eq(albumRating.userId, userId), eq(albumRating.albumId, albumId)),
    columns: { score: true },
  });
  return row?.score ?? null;
}

/** albumId -> community average (in stars, 0.5–5) and number of ratings, for albums with ratings. */
export async function getAlbumAverages(albumIds: string[]) {
  if (albumIds.length === 0) return new Map<string, { average: number; count: number }>();
  const rows = await db
    .select({
      albumId: albumRating.albumId,
      average: sql<number>`avg(${albumRating.score})::float / 2`,
      count: sql<number>`count(*)::int`,
    })
    .from(albumRating)
    .where(inArray(albumRating.albumId, albumIds))
    .groupBy(albumRating.albumId);
  return new Map(rows.map((row) => [row.albumId, { average: row.average, count: row.count }]));
}

/** albumId -> the user's score (1–10), for the albums among `albumIds` they rated. */
export async function getUserAlbumRatings(userId: string, albumIds: string[]) {
  if (albumIds.length === 0) return new Map<string, number>();
  const rows = await db
    .select({ albumId: albumRating.albumId, score: albumRating.score })
    .from(albumRating)
    .where(and(eq(albumRating.userId, userId), inArray(albumRating.albumId, albumIds)));
  return new Map(rows.map((row) => [row.albumId, row.score]));
}

export async function getUserArtistRating(userId: string, artistId: string) {
  const row = await db.query.artistRating.findFirst({
    where: and(eq(artistRating.userId, userId), eq(artistRating.artistId, artistId)),
    columns: { score: true },
  });
  return row?.score ?? null;
}

/** The user's review of an album, or null if they haven't posted one. `body` is null for a rating-only review. */
export async function getUserReview(userId: string, albumId: string) {
  const row = await db.query.review.findFirst({
    where: and(eq(review.userId, userId), eq(review.albumId, albumId)),
    columns: { body: true },
  });
  return row ?? null;
}

export type ReviewWithAuthor = {
  id: string;
  /** null for a rating-only review. */
  body: string | null;
  createdAt: Date;
  updatedAt: Date;
  score: number | null;
  author: { id: string; name: string; username: string | null };
  /** The author likes the album: a heart next to their stars. */
  authorLikedAlbum: boolean;
  /** The viewer's like on the review; null for rating-only reviews, which can't be liked. */
  likes: LikeState | null;
  /** The author's top 3 songs of the album, best first (may be empty). */
  topPicks: string[];
};

/** Most recent reviews of an album, with the author's rating of it and likes as seen by `viewerId`. */
export async function getAlbumReviews(albumId: string, viewerId: string | null, limit = 20): Promise<ReviewWithAuthor[]> {
  const rows = await db
    .select({
      id: review.id,
      body: review.body,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
      score: albumRating.score,
      authorLikedAlbum: likesAlbumSql(review.userId, review.albumId),
      authorId: user.id,
      authorName: user.name,
      authorUsername: user.username,
    })
    .from(review)
    .innerJoin(user, eq(user.id, review.userId))
    .leftJoin(
      albumRating,
      and(eq(albumRating.userId, review.userId), eq(albumRating.albumId, review.albumId)),
    )
    .where(eq(review.albumId, albumId))
    .orderBy(desc(review.createdAt))
    .limit(limit);

  const [likes, picks] = await Promise.all([
    getReviewLikeStates(new Map(rows.filter((row) => row.body).map((row) => [row.id, row.authorId])), viewerId),
    getTopTrackPicks(albumId, rows.map((row) => row.authorId)),
  ]);
  return rows.map(({ authorId, authorName, authorUsername, ...rest }) => ({
    ...rest,
    author: { id: authorId, name: authorName, username: authorUsername },
    likes: likes.get(rest.id) ?? null,
    topPicks: picks.get(authorId) ?? [],
  }));
}
