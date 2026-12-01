import "server-only";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { album, box, boxAlbum, follow, user } from "@/db/schema";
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
export async function getUserBoxes(userId: string) {
  const rows = await db
    .select(boxColumns)
    .from(box)
    .innerJoin(user, eq(user.id, box.userId))
    .where(eq(box.userId, userId))
    .orderBy(desc(box.updatedAt));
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
