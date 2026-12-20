import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { album, albumRating, review, user } from "@/db/schema";
import { coverArtUrl } from "@/lib/music/catalog";
import { likesAlbumSql } from "./like-sql";
import { getAlbumCredits, type Activity } from "./profiles";

export type ReviewActivity = Extract<Activity, { kind: "review" }>;

/** Columns for a review shown as an activity item: author, album and the author's score. */
export const reviewActivityColumns = {
  reviewId: review.id,
  body: review.body,
  at: review.createdAt,
  updatedAt: review.updatedAt,
  score: albumRating.score,
  authorLiked: likesAlbumSql(review.userId, review.albumId),
  userId: user.id,
  name: user.name,
  username: user.username,
  albumId: album.id,
  mbid: album.mbid,
  title: album.title,
  firstReleaseDate: album.firstReleaseDate,
  coverUrl: album.coverUrl,
};

type ReviewActivityRow = {
  reviewId: string;
  body: string | null;
  at: Date;
  score: number | null;
  authorLiked: boolean;
  userId: string;
  name: string;
  username: string | null;
  albumId: string;
  mbid: string;
  title: string;
  firstReleaseDate: string | null;
  coverUrl: string | null;
};

/** Turns rows selected with `reviewActivityColumns` into activity items. */
export async function toReviewActivities(rows: ReviewActivityRow[]): Promise<ReviewActivity[]> {
  const credits = await getAlbumCredits([...new Set(rows.map((row) => row.albumId))]);
  return rows.map((row) => ({
    kind: "review" as const,
    at: row.at,
    user: { id: row.userId, name: row.name, username: row.username },
    album: {
      mbid: row.mbid,
      title: row.title,
      year: row.firstReleaseDate?.slice(0, 4) ?? null,
      coverUrl: row.coverUrl ?? coverArtUrl(row.mbid),
      artists: credits.get(row.albumId) ?? [],
    },
    score: row.score,
    likedAlbum: row.authorLiked,
    body: row.body,
    reviewId: row.reviewId,
  }));
}

/** Reviews with their author, album and score; add more joins, `where` and order. */
export function selectReviewActivities() {
  return db
    .select(reviewActivityColumns)
    .from(review)
    .innerJoin(user, eq(user.id, review.userId))
    .innerJoin(album, eq(album.id, review.albumId))
    .leftJoin(albumRating, and(eq(albumRating.userId, review.userId), eq(albumRating.albumId, review.albumId)))
    .$dynamic();
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One review by id, or null. `edited` is true when it was changed after posting. */
export async function getReview(
  id: string,
): Promise<(ReviewActivity & { albumId: string; edited: boolean }) | null> {
  if (!UUID_PATTERN.test(id)) return null;
  const rows = await selectReviewActivities().where(eq(review.id, id)).limit(1);
  if (rows.length === 0) return null;
  const [item] = await toReviewActivities(rows);
  return { ...item, albumId: rows[0].albumId, edited: rows[0].updatedAt.getTime() - rows[0].at.getTime() > 60_000 };
}
