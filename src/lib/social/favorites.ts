import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { album, favoriteAlbum } from "@/db/schema";
import { coverArtUrl } from "@/lib/music/catalog";
import { getAlbumCredits, type ActivityAlbum } from "./profiles";

/** How many favorite albums a profile shows. */
export const BIG3_SIZE = 3;

export type FavoriteAlbum = ActivityAlbum & { albumId: string; position: number };

/** A user's Big 3, in order (may have fewer than 3). */
export async function getBig3(userId: string): Promise<FavoriteAlbum[]> {
  const rows = await db
    .select({
      albumId: album.id,
      mbid: album.mbid,
      title: album.title,
      firstReleaseDate: album.firstReleaseDate,
      coverUrl: album.coverUrl,
      position: favoriteAlbum.position,
    })
    .from(favoriteAlbum)
    .innerJoin(album, eq(album.id, favoriteAlbum.albumId))
    .where(eq(favoriteAlbum.userId, userId))
    .orderBy(asc(favoriteAlbum.position));

  const credits = await getAlbumCredits(rows.map((row) => row.albumId));
  return rows.map((row) => ({
    albumId: row.albumId,
    position: row.position,
    mbid: row.mbid,
    title: row.title,
    year: row.firstReleaseDate?.slice(0, 4) ?? null,
    coverUrl: row.coverUrl ?? coverArtUrl(row.mbid),
    artists: credits.get(row.albumId) ?? [],
  }));
}
