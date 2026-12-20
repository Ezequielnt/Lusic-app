import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { album, listen } from "@/db/schema";
import { coverArtUrl } from "@/lib/music/catalog";
import { getAlbumCredits, type ActivityAlbum } from "./profiles";

export type OwnListen = { id: string; listenedOn: string; note: string | null; score: number | null };

/** The user's listens of one album, latest first (for the album page). */
export async function getUserAlbumListens(userId: string, albumId: string): Promise<OwnListen[]> {
  return db
    .select({ id: listen.id, listenedOn: listen.listenedOn, note: listen.note, score: listen.score })
    .from(listen)
    .where(and(eq(listen.userId, userId), eq(listen.albumId, albumId)))
    .orderBy(desc(listen.listenedOn), desc(listen.createdAt));
}

export type DiaryEntry = OwnListen & { album: ActivityAlbum; relisten: boolean };

/** A user's diary, latest listen first. `relisten` marks albums they had logged before. */
export async function getDiary(userId: string, limit = 200): Promise<DiaryEntry[]> {
  const rows = await db
    .select({
      id: listen.id,
      listenedOn: listen.listenedOn,
      note: listen.note,
      score: listen.score,
      relisten: sql<boolean>`row_number() over (partition by ${listen.albumId} order by ${listen.listenedOn}, ${listen.createdAt}) > 1`,
      albumId: album.id,
      mbid: album.mbid,
      title: album.title,
      firstReleaseDate: album.firstReleaseDate,
      coverUrl: album.coverUrl,
    })
    .from(listen)
    .innerJoin(album, eq(album.id, listen.albumId))
    .where(eq(listen.userId, userId))
    .orderBy(desc(listen.listenedOn), desc(listen.createdAt))
    .limit(limit);

  const credits = await getAlbumCredits([...new Set(rows.map((row) => row.albumId))]);
  return rows.map((row) => ({
    id: row.id,
    listenedOn: row.listenedOn,
    note: row.note,
    score: row.score,
    relisten: row.relisten,
    album: {
      mbid: row.mbid,
      title: row.title,
      year: row.firstReleaseDate?.slice(0, 4) ?? null,
      coverUrl: row.coverUrl ?? coverArtUrl(row.mbid),
      artists: credits.get(row.albumId) ?? [],
    },
  }));
}
