import "server-only";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { album, box, boxAlbum, boxComment, boxLike, follow, user } from "@/db/schema";
import { coverArtUrl } from "@/lib/music/catalog";
import { getAlbumCredits, type ActivityAlbum, type PublicUser } from "./profiles";

export type BoxSummary = {
  id: string;
  title: string;
  description: string | null;
  ranked: boolean;
  createdAt: Date;
  updatedAt: Date;
  author: PublicUser;
  albumCount: number;
  /** Boxes are the one place where like counts are shown. */
  likeCount: number;
  /** Covers of the first few albums, for the card. */
  covers: { mbid: string; url: string; title: string }[];
};

export type BoxAlbum = ActivityAlbum & { albumId: string; position: number };

export type BoxDetail = Omit<BoxSummary, "covers"> & { albums: BoxAlbum[] };

const COVERS_PER_CARD = 4;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isBoxId(value: string) {
  return UUID_PATTERN.test(value);
}

type BoxRow = {
  id: string;
  title: string;
  description: string | null;
  ranked: boolean;
  createdAt: Date;
  updatedAt: Date;
  authorId: string;
  authorName: string;
  authorUsername: string | null;
  albumCount: number;
  likeCount: number;
};

const boxColumns = {
  id: box.id,
  title: box.title,
  description: box.description,
  ranked: box.ranked,
  createdAt: box.createdAt,
  updatedAt: box.updatedAt,
  authorId: user.id,
  authorName: user.name,
  authorUsername: user.username,
  albumCount: sql<number>`(select count(*)::int from ${boxAlbum} where ${boxAlbum.boxId} = ${box.id})`,
  likeCount: sql<number>`(select count(*)::int from ${boxLike} where ${boxLike.boxId} = ${box.id})`,
};

/** Adds the first covers of each box. */
async function withCovers(rows: BoxRow[]): Promise<BoxSummary[]> {
  const ids = rows.map((row) => row.id);
  const covers =
    ids.length === 0
      ? []
      : await db
          .select({ boxId: boxAlbum.boxId, mbid: album.mbid, title: album.title, coverUrl: album.coverUrl })
          .from(boxAlbum)
          .innerJoin(album, eq(album.id, boxAlbum.albumId))
          .where(and(inArray(boxAlbum.boxId, ids), sql`${boxAlbum.position} <= ${COVERS_PER_CARD}`))
          .orderBy(asc(boxAlbum.position));

  return rows.map(({ authorId, authorName, authorUsername, ...row }) => ({
    ...row,
    author: { id: authorId, name: authorName, username: authorUsername },
    covers: covers
      .filter((cover) => cover.boxId === row.id)
      .map((cover) => ({ mbid: cover.mbid, title: cover.title, url: cover.coverUrl ?? coverArtUrl(cover.mbid) })),
  }));
}

/** Most recently updated boxes from everyone, skipping empty ones. */
export async function getRecentBoxes(limit = 24) {
  const rows = await db
    .select(boxColumns)
    .from(box)
    .innerJoin(user, eq(user.id, box.userId))
    .where(sql`exists (select 1 from ${boxAlbum} where ${boxAlbum.boxId} = ${box.id})`)
    .orderBy(desc(box.updatedAt))
    .limit(limit);
  return withCovers(rows);
}

/**
 * Boxes the community is liking: likes from the last 30 days, each worth half as
 * much per week of age, so new favourites can rise. Ties go to the most liked overall.
 */
export async function getPopularBoxes(limit = 6) {
  const recent = sql<number>`coalesce((
    select sum(power(0.5, extract(epoch from now() - ${boxLike.createdAt}) / 604800))
    from ${boxLike}
    where ${boxLike.boxId} = ${box.id} and ${boxLike.createdAt} > now() - interval '30 days'
  ), 0)`;
  const total = sql<number>`(select count(*) from ${boxLike} where ${boxLike.boxId} = ${box.id})`;
  const rows = await db
    .select(boxColumns)
    .from(box)
    .innerJoin(user, eq(user.id, box.userId))
    .where(
      and(
        sql`exists (select 1 from ${boxAlbum} where ${boxAlbum.boxId} = ${box.id})`,
        sql`exists (select 1 from ${boxLike} where ${boxLike.boxId} = ${box.id} and ${boxLike.createdAt} > now() - interval '30 days')`,
      ),
    )
    .orderBy(desc(recent), desc(total), desc(box.updatedAt))
    .limit(limit);
  return withCovers(rows);
}

/** Non-empty boxes created by the people `followerId` follows since `since`, newest first. */
export async function getFollowingBoxes(followerId: string, since: Date, limit = 12) {
  const rows = await db
    .select(boxColumns)
    .from(box)
    .innerJoin(user, eq(user.id, box.userId))
    .where(
      and(
        inArray(box.userId, db.select({ id: follow.followingId }).from(follow).where(eq(follow.followerId, followerId))),
        gte(box.createdAt, since),
        sql`exists (select 1 from ${boxAlbum} where ${boxAlbum.boxId} = ${box.id})`,
      ),
    )
    .orderBy(desc(box.createdAt))
    .limit(limit);
  return withCovers(rows);
}

/** A user's boxes, newest first. Includes empty ones. */
/** A user's boxes, most recently updated first, or most liked first with `order: "likes"`. */
export async function getUserBoxes(userId: string, order: "updated" | "likes" = "updated") {
  const rows = await db
    .select(boxColumns)
    .from(box)
    .innerJoin(user, eq(user.id, box.userId))
    .where(eq(box.userId, userId))
    .orderBy(...(order === "likes" ? [desc(boxColumns.likeCount), desc(box.updatedAt)] : [desc(box.updatedAt)]));
  return withCovers(rows);
}

/** Boxes that include an album, most recently updated first. */
export async function getBoxesWithAlbum(albumId: string, limit = 6) {
  const rows = await db
    .select(boxColumns)
    .from(boxAlbum)
    .innerJoin(box, eq(box.id, boxAlbum.boxId))
    .innerJoin(user, eq(user.id, box.userId))
    .where(eq(boxAlbum.albumId, albumId))
    .orderBy(desc(box.updatedAt))
    .limit(limit);
  return withCovers(rows);
}

/** The user's boxes, marking which ones already hold the album (for "Add to a box"). */
export async function getBoxChoices(userId: string, albumId: string) {
  return db
    .select({
      id: box.id,
      title: box.title,
      contains: sql<boolean>`exists (select 1 from ${boxAlbum} where ${boxAlbum.boxId} = ${box.id} and ${boxAlbum.albumId} = ${albumId})`,
    })
    .from(box)
    .where(eq(box.userId, userId))
    .orderBy(desc(box.updatedAt));
}

export async function getBox(id: string): Promise<BoxDetail | null> {
  if (!isBoxId(id)) return null;
  const [row] = await db
    .select(boxColumns)
    .from(box)
    .innerJoin(user, eq(user.id, box.userId))
    .where(eq(box.id, id));
  if (!row) return null;

  const albums = await db
    .select({
      albumId: album.id,
      mbid: album.mbid,
      title: album.title,
      firstReleaseDate: album.firstReleaseDate,
      coverUrl: album.coverUrl,
      position: boxAlbum.position,
    })
    .from(boxAlbum)
    .innerJoin(album, eq(album.id, boxAlbum.albumId))
    .where(eq(boxAlbum.boxId, id))
    .orderBy(asc(boxAlbum.position));
  const credits = await getAlbumCredits(albums.map((a) => a.albumId));

  const { authorId, authorName, authorUsername, ...rest } = row;
  return {
    ...rest,
    author: { id: authorId, name: authorName, username: authorUsername },
    albums: albums.map((a) => ({
      albumId: a.albumId,
      position: a.position,
      mbid: a.mbid,
      title: a.title,
      year: a.firstReleaseDate?.slice(0, 4) ?? null,
      coverUrl: a.coverUrl ?? coverArtUrl(a.mbid),
      artists: credits.get(a.albumId) ?? [],
    })),
  };
}

/** Whether `viewerId` likes a box. */
export async function isBoxLiked(boxId: string, viewerId: string | null) {
  if (!viewerId) return false;
  const row = await db.query.boxLike.findFirst({
    where: and(eq(boxLike.userId, viewerId), eq(boxLike.boxId, boxId)),
    columns: { createdAt: true },
  });
  return Boolean(row);
}

/** Boxes a user liked, most recently liked first, skipping empty ones. */
export async function getUserLikedBoxes(userId: string, limit = 30) {
  const rows = await db
    .select(boxColumns)
    .from(boxLike)
    .innerJoin(box, eq(box.id, boxLike.boxId))
    .innerJoin(user, eq(user.id, box.userId))
    .where(and(eq(boxLike.userId, userId), sql`exists (select 1 from ${boxAlbum} where ${boxAlbum.boxId} = ${box.id})`))
    .orderBy(desc(boxLike.createdAt))
    .limit(limit);
  return withCovers(rows);
}

export type BoxComment = { id: string; body: string; createdAt: Date; author: PublicUser };

/** A box's comments, oldest first. */
export async function getBoxComments(boxId: string, limit = 200): Promise<BoxComment[]> {
  const rows = await db
    .select({
      id: boxComment.id,
      body: boxComment.body,
      createdAt: boxComment.createdAt,
      authorId: user.id,
      authorName: user.name,
      authorUsername: user.username,
    })
    .from(boxComment)
    .innerJoin(user, eq(user.id, boxComment.userId))
    .where(eq(boxComment.boxId, boxId))
    .orderBy(asc(boxComment.createdAt))
    .limit(limit);
  return rows.map(({ authorId, authorName, authorUsername, ...row }) => ({
    ...row,
    author: { id: authorId, name: authorName, username: authorUsername },
  }));
}

/** Non-empty boxes whose title or description contains `q`, title matches and most liked first. */
export async function searchBoxes(q: string, limit = 50) {
  const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await db
    .select(boxColumns)
    .from(box)
    .innerJoin(user, eq(user.id, box.userId))
    .where(
      and(
        sql`(${box.title} ilike ${pattern} or ${box.description} ilike ${pattern})`,
        sql`exists (select 1 from ${boxAlbum} where ${boxAlbum.boxId} = ${box.id})`,
      ),
    )
    .orderBy(desc(sql`${box.title} ilike ${pattern}`), desc(boxColumns.likeCount), desc(box.updatedAt))
    .limit(limit);
  return withCovers(rows);
}
