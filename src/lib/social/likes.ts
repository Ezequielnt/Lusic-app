import "server-only";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { album, albumLike, albumRating, review, reviewLike, track, trackLike, user } from "@/db/schema";
import { coverArtUrl, type AlbumSummary } from "@/lib/music/catalog";
import { likesAlbumSql } from "./like-sql";
import { getAlbumCredits, type Activity, type ActivityAlbum } from "./profiles";

// Like counts are never shown: a like is a personal mark that shows up on your
// own reviews and in your Likes log. Review likes still rank popular reviews.

export type LikeState = {
  /** Whether the viewer has liked it. */
  liked: boolean;
  /** Signed in and (for reviews) not the author: the viewer can like it. */
  canLike: boolean;
  signedIn: boolean;
};

/** Which of `reviewIds` the viewer has liked. */
async function likedReviewIds(reviewIds: string[], viewerId: string | null) {
  if (!viewerId || reviewIds.length === 0) return new Set<string>();
  const rows = await db
    .select({ reviewId: reviewLike.reviewId })
    .from(reviewLike)
    .where(and(eq(reviewLike.userId, viewerId), inArray(reviewLike.reviewId, reviewIds)));
  return new Set(rows.map((row) => row.reviewId));
}

/** Like state for each review, keyed by id. `authors` maps review id -> author id. */
export async function getReviewLikeStates(authors: Map<string, string>, viewerId: string | null) {
  const liked = await likedReviewIds([...authors.keys()], viewerId);
  return new Map<string, LikeState>(
    [...authors].map(([id, authorId]) => [
      id,
      { liked: liked.has(id), canLike: viewerId !== null && viewerId !== authorId, signedIn: viewerId !== null },
    ]),
  );
}

/** Adds `likes` (the viewer's like state) to each written review in a list of items. */
export async function withReviewLikes<
  T extends { kind: string; reviewId?: string; body?: string | null; user: { id: string } },
>(items: T[], viewerId: string | null): Promise<(T & { likes?: LikeState })[]> {
  const authors = new Map(
    items.flatMap((item) =>
      item.kind === "review" && item.body && item.reviewId ? [[item.reviewId, item.user.id] as const] : [],
    ),
  );
  const states = await getReviewLikeStates(authors, viewerId);
  return items.map((item) => {
    const likes = item.reviewId ? states.get(item.reviewId) : undefined;
    return likes ? { ...item, likes } : item;
  });
}

/** Whether `viewerId` likes an album. */
export async function isAlbumLiked(albumId: string, viewerId: string | null) {
  if (!viewerId) return false;
  const row = await db.query.albumLike.findFirst({
    where: and(eq(albumLike.userId, viewerId), eq(albumLike.albumId, albumId)),
    columns: { createdAt: true },
  });
  return Boolean(row);
}

/** Ids of the album's songs that `viewerId` likes. */
export async function getLikedTrackIds(albumId: string, viewerId: string | null) {
  if (!viewerId) return new Set<string>();
  const rows = await db
    .select({ trackId: trackLike.trackId })
    .from(trackLike)
    .innerJoin(track, eq(track.id, trackLike.trackId))
    .where(and(eq(trackLike.userId, viewerId), eq(track.albumId, albumId)));
  return new Set(rows.map((row) => row.trackId));
}

// ---------- Likes log (profile tab) ----------

export type LikedAlbum = AlbumSummary & { likedAt: Date };

/** Albums a user likes, most recently liked first. */
export async function getUserLikedAlbums(userId: string, limit = 60): Promise<LikedAlbum[]> {
  const rows = await db
    .select({
      id: album.id,
      mbid: album.mbid,
      title: album.title,
      type: album.type,
      secondaryTypes: album.secondaryTypes,
      firstReleaseDate: album.firstReleaseDate,
      coverUrl: album.coverUrl,
      likedAt: albumLike.createdAt,
    })
    .from(albumLike)
    .innerJoin(album, eq(album.id, albumLike.albumId))
    .where(eq(albumLike.userId, userId))
    .orderBy(desc(albumLike.createdAt))
    .limit(limit);
  const credits = await getAlbumCredits(rows.map((row) => row.id));
  return rows.map((row) => ({
    mbid: row.mbid,
    title: row.title,
    type: row.type,
    secondaryTypes: row.secondaryTypes,
    year: row.firstReleaseDate?.slice(0, 4) ?? null,
    coverUrl: row.coverUrl ?? coverArtUrl(row.mbid),
    artists: credits.get(row.id) ?? [],
    likedAt: row.likedAt,
  }));
}

export type LikedTrack = { id: string; title: string; lengthMs: number | null; likedAt: Date; album: ActivityAlbum };

/** Songs a user likes, most recently liked first. */
export async function getUserLikedTracks(userId: string, limit = 100): Promise<LikedTrack[]> {
  const rows = await db
    .select({
      id: track.id,
      title: track.title,
      lengthMs: track.lengthMs,
      likedAt: trackLike.createdAt,
      albumId: album.id,
      mbid: album.mbid,
      albumTitle: album.title,
      firstReleaseDate: album.firstReleaseDate,
      coverUrl: album.coverUrl,
    })
    .from(trackLike)
    .innerJoin(track, eq(track.id, trackLike.trackId))
    .innerJoin(album, eq(album.id, track.albumId))
    .where(eq(trackLike.userId, userId))
    .orderBy(desc(trackLike.createdAt))
    .limit(limit);
  const credits = await getAlbumCredits([...new Set(rows.map((row) => row.albumId))]);
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    lengthMs: row.lengthMs,
    likedAt: row.likedAt,
    album: {
      mbid: row.mbid,
      title: row.albumTitle,
      year: row.firstReleaseDate?.slice(0, 4) ?? null,
      coverUrl: row.coverUrl ?? coverArtUrl(row.mbid),
      artists: credits.get(row.albumId) ?? [],
    },
  }));
}

/** Reviews a user liked, most recently liked first, as activity items by their authors. */
export async function getUserLikedReviews(userId: string, limit = 30): Promise<Extract<Activity, { kind: "review" }>[]> {
  const rows = await db
    .select({
      reviewId: review.id,
      body: review.body,
      at: review.createdAt,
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
    })
    .from(reviewLike)
    .innerJoin(review, eq(review.id, reviewLike.reviewId))
    .innerJoin(user, eq(user.id, review.userId))
    .innerJoin(album, eq(album.id, review.albumId))
    .leftJoin(albumRating, and(eq(albumRating.userId, review.userId), eq(albumRating.albumId, review.albumId)))
    .where(and(eq(reviewLike.userId, userId), isNotNull(review.body)))
    .orderBy(desc(reviewLike.createdAt))
    .limit(limit);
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

/** Which of `trackIds` the viewer likes. */
export async function getLikedTrackIdsAmong(trackIds: string[], viewerId: string | null) {
  if (!viewerId || trackIds.length === 0) return new Set<string>();
  const rows = await db
    .select({ trackId: trackLike.trackId })
    .from(trackLike)
    .where(and(eq(trackLike.userId, viewerId), inArray(trackLike.trackId, trackIds)));
  return new Set(rows.map((row) => row.trackId));
}
