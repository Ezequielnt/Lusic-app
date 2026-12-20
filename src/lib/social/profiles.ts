import "server-only";
import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { album, albumArtist, albumRating, artist, follow, review, user } from "@/db/schema";
import { coverArtUrl, type CreditedArtist } from "@/lib/music/catalog";
import { likesAlbumSql } from "./like-sql";
import type { LikeState } from "./likes";

export type PublicUser = { id: string; name: string; username: string | null };

export type Profile = PublicUser & {
  bio: string | null;
  createdAt: Date;
  counts: { ratings: number; reviews: number; followers: number; following: number };
};

export type ActivityAlbum = {
  mbid: string;
  title: string;
  year: string | null;
  coverUrl: string;
  artists: CreditedArtist[];
};

export type Activity =
  | {
      kind: "rating";
      at: Date;
      user: PublicUser;
      album: ActivityAlbum;
      score: number;
      /** The author likes the album: shown as a heart next to their stars. */
      likedAlbum: boolean;
    }
  | {
      kind: "review";
      at: Date;
      user: PublicUser;
      album: ActivityAlbum;
      score: number | null;
      /** The author likes the album: shown as a heart next to their stars. */
      likedAlbum: boolean;
      body: string | null;
      reviewId: string;
      /** The viewer's like on the review. Filled in by `withReviewLikes`. */
      likes?: LikeState;
    };

const publicUserColumns = { id: user.id, name: user.name, username: user.username };

// ---------- Profiles ----------

/** Looks up a profile by username (case-insensitive). Deduplicated per request. */
export const getProfile = cache(async (username: string): Promise<Profile | null> => {
  const row = await db.query.user.findFirst({
    where: eq(user.username, username.toLowerCase()),
    columns: { id: true, name: true, username: true, bio: true, createdAt: true },
  });
  if (!row) return null;

  const [[ratings], [reviews], [followers], [following]] = await Promise.all([
    db.select({ n: count() }).from(albumRating).where(eq(albumRating.userId, row.id)),
    db.select({ n: count() }).from(review).where(eq(review.userId, row.id)),
    db.select({ n: count() }).from(follow).where(eq(follow.followingId, row.id)),
    db.select({ n: count() }).from(follow).where(eq(follow.followerId, row.id)),
  ]);

  return {
    ...row,
    counts: { ratings: ratings.n, reviews: reviews.n, followers: followers.n, following: following.n },
  };
});

export async function isFollowing(followerId: string, followingId: string) {
  const row = await db.query.follow.findFirst({
    where: and(eq(follow.followerId, followerId), eq(follow.followingId, followingId)),
    columns: { createdAt: true },
  });
  return Boolean(row);
}

/** People who follow `userId`, newest first. */
export async function getFollowers(userId: string, limit = 100): Promise<PublicUser[]> {
  return db
    .select(publicUserColumns)
    .from(follow)
    .innerJoin(user, eq(user.id, follow.followerId))
    .where(eq(follow.followingId, userId))
    .orderBy(desc(follow.createdAt))
    .limit(limit);
}

/** People `userId` follows, newest first. */
export async function getFollowing(userId: string, limit = 100): Promise<PublicUser[]> {
  return db
    .select(publicUserColumns)
    .from(follow)
    .innerJoin(user, eq(user.id, follow.followingId))
    .where(eq(follow.followerId, userId))
    .orderBy(desc(follow.createdAt))
    .limit(limit);
}

export type UserSearchResult = PublicUser & { followers: number; viewerFollows: boolean };

/**
 * People whose username or display name contains `q` (a leading "@" is ignored).
 * Exact username first, then username/name prefixes, then the most followed.
 * Pass `viewerId` to know whom the viewer already follows; the viewer is left out.
 */
export async function searchUsers(q: string, viewerId?: string, limit = 50): Promise<UserSearchResult[]> {
  const term = q.replace(/^@+/, "").trim().toLowerCase();
  if (term.length < 2) return [];
  const escaped = term.replace(/[\\%_]/g, (c) => `\\${c}`);
  const contains = `%${escaped}%`;
  const prefix = `${escaped}%`;

  const followers = sql<number>`(select count(*)::int from ${follow} where ${follow.followingId} = ${user.id})`;
  const viewerFollows = viewerId
    ? sql<boolean>`exists (select 1 from ${follow} where ${follow.followerId} = ${viewerId} and ${follow.followingId} = ${user.id})`
    : sql<boolean>`false`;

  return db
    .select({ ...publicUserColumns, followers, viewerFollows })
    .from(user)
    .where(
      and(
        sql`${user.username} is not null`,
        sql`(${user.username} ilike ${contains} or ${user.name} ilike ${contains})`,
        viewerId ? sql`${user.id} <> ${viewerId}` : undefined,
      ),
    )
    .orderBy(
      desc(sql`${user.username} = ${term}`),
      desc(sql`${user.username} ilike ${prefix} or ${user.name} ilike ${prefix}`),
      desc(followers),
      asc(user.username),
    )
    .limit(limit);
}

// ---------- Activity ----------

/** Artist credits for a set of albums, keyed by album id. */
export async function getAlbumCredits(albumIds: string[]) {
  const credits = new Map<string, CreditedArtist[]>();
  if (albumIds.length === 0) return credits;

  const rows = await db
    .select({
      albumId: albumArtist.albumId,
      mbid: artist.mbid,
      name: artist.name,
      joinPhrase: albumArtist.joinPhrase,
    })
    .from(albumArtist)
    .innerJoin(artist, eq(artist.id, albumArtist.artistId))
    .where(inArray(albumArtist.albumId, albumIds))
    .orderBy(asc(albumArtist.position));

  for (const { albumId, ...credit } of rows) {
    credits.set(albumId, [...(credits.get(albumId) ?? []), credit]);
  }
  return credits;
}

type AlbumRow = { albumId: string; mbid: string; title: string; firstReleaseDate: string | null; coverUrl: string | null };

/** Loads artist credits for the rows' albums and returns a row -> ActivityAlbum mapper. */
async function albumMapper(rows: AlbumRow[]) {
  const credits = await getAlbumCredits([...new Set(rows.map((row) => row.albumId))]);
  return (row: AlbumRow): ActivityAlbum => ({
    mbid: row.mbid,
    title: row.title,
    year: row.firstReleaseDate?.slice(0, 4) ?? null,
    coverUrl: row.coverUrl ?? coverArtUrl(row.mbid),
    artists: credits.get(row.albumId) ?? [],
  });
}

const toUser = (row: PublicUser): PublicUser => ({ id: row.id, name: row.name, username: row.username });

type ActivityFilter = { userIds?: string[]; followerId?: string };

/**
 * Recent ratings and reviews, newest first. Filter by authors (`userIds`),
 * by the people someone follows (`followerId`), or neither (everyone).
 * A rating that comes with a review is shown once, as the review.
 */
async function getActivity(filter: ActivityFilter, limit: number): Promise<Activity[]> {
  const authorIds = filter.followerId
    ? db.select({ id: follow.followingId }).from(follow).where(eq(follow.followerId, filter.followerId))
    : filter.userIds;

  const byAuthor = (column: typeof review.userId | typeof albumRating.userId) =>
    authorIds === undefined ? undefined : inArray(column, authorIds);

  const albumColumns = {
    albumId: album.id,
    mbid: album.mbid,
    title: album.title,
    firstReleaseDate: album.firstReleaseDate,
    coverUrl: album.coverUrl,
  };

  const [reviews, ratings] = await Promise.all([
    db
      .select({
        ...albumColumns,
        ...publicUserColumns,
        reviewId: review.id,
        body: review.body,
        at: review.createdAt,
        score: albumRating.score,
        likedAlbum: likesAlbumSql(review.userId, review.albumId),
      })
      .from(review)
      .innerJoin(user, eq(user.id, review.userId))
      .innerJoin(album, eq(album.id, review.albumId))
      .leftJoin(albumRating, and(eq(albumRating.userId, review.userId), eq(albumRating.albumId, review.albumId)))
      .where(byAuthor(review.userId))
      .orderBy(desc(review.createdAt))
      .limit(limit),
    db
      .select({
        ...albumColumns,
        ...publicUserColumns,
        at: albumRating.updatedAt,
        score: albumRating.score,
        likedAlbum: likesAlbumSql(albumRating.userId, albumRating.albumId),
      })
      .from(albumRating)
      .innerJoin(user, eq(user.id, albumRating.userId))
      .innerJoin(album, eq(album.id, albumRating.albumId))
      .leftJoin(review, and(eq(review.userId, albumRating.userId), eq(review.albumId, albumRating.albumId)))
      .where(and(isNull(review.id), byAuthor(albumRating.userId)))
      .orderBy(desc(albumRating.updatedAt))
      .limit(limit),
  ]);

  const toAlbum = await albumMapper([...reviews, ...ratings]);

  const items: Activity[] = [
    ...reviews.map((row) => ({
      kind: "review" as const,
      at: row.at,
      user: toUser(row),
      album: toAlbum(row),
      score: row.score,
      likedAlbum: row.likedAlbum,
      body: row.body,
      reviewId: row.reviewId,
    })),
    ...ratings.map((row) => ({
      kind: "rating" as const,
      at: row.at,
      user: toUser(row),
      album: toAlbum(row),
      score: row.score,
      likedAlbum: row.likedAlbum,
    })),
  ];

  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}

export function getUserActivity(userId: string, limit = 30) {
  return getActivity({ userIds: [userId] }, limit);
}

/** Activity from the people `userId` follows. */
export function getFeed(userId: string, limit = 50) {
  return getActivity({ followerId: userId }, limit);
}

/** Recent activity from everyone, for when your feed is empty. */
export function getGlobalActivity(limit = 30) {
  return getActivity({}, limit);
}

/** Number of users `userId` follows. */
export async function countFollowing(userId: string) {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(follow).where(eq(follow.followerId, userId));
  return row.n;
}
