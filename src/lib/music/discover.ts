import "server-only";
import { desc, eq, gte, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { album, albumRating } from "@/db/schema";
import { getAlbumCredits } from "@/lib/social/profiles";
import { coverArtUrl } from "./cover-art";
import type { AlbumSummary } from "./catalog";

/** Cache tag for anything derived from ratings; rating actions invalidate it. */
export const RATINGS_TAG = "ratings";

export type RankedAlbum = AlbumSummary & {
  /** Average in stars (0.5–5). */
  average: number;
  ratingCount: number;
};

// Bayesian average: each album starts with PRIOR_WEIGHT "virtual" ratings of
// PRIOR_SCORE (3 stars, a neutral middle), so a single 5-star rating can't
// outrank many 4.5s. A fixed prior works better than the site-wide mean while
// there are few ratings, since early ratings tend to be high.
const PRIOR_WEIGHT = 5;
const PRIOR_SCORE = 6;

type Row = {
  id: string;
  mbid: string;
  title: string;
  type: AlbumSummary["type"];
  secondaryTypes: string[];
  firstReleaseDate: string | null;
  coverUrl: string | null;
  average: number;
  ratingCount: number;
};

async function withCredits(rows: Row[]): Promise<RankedAlbum[]> {
  const credits = await getAlbumCredits(rows.map((row) => row.id));
  return rows.map((row) => ({
    mbid: row.mbid,
    title: row.title,
    type: row.type,
    secondaryTypes: row.secondaryTypes,
    year: row.firstReleaseDate?.slice(0, 4) ?? null,
    coverUrl: row.coverUrl ?? coverArtUrl(row.mbid),
    artists: credits.get(row.id) ?? [],
    average: row.average,
    ratingCount: row.ratingCount,
  }));
}

const albumColumns = {
  id: album.id,
  mbid: album.mbid,
  title: album.title,
  type: album.type,
  secondaryTypes: album.secondaryTypes,
  firstReleaseDate: album.firstReleaseDate,
  coverUrl: album.coverUrl,
};

/** Albums rated most often in the last `days` days. */
export async function getPopularAlbums(days = 7, limit = 12): Promise<RankedAlbum[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_TAG);

  const since = sql`now() - make_interval(days => ${days})`;
  const recent = db
    .select({ albumId: albumRating.albumId, recentCount: sql<number>`count(*)::int`.as("recent_count") })
    .from(albumRating)
    .where(gte(albumRating.updatedAt, since))
    .groupBy(albumRating.albumId)
    .as("recent");

  const rows = await db
    .select({
      ...albumColumns,
      average: sql<number>`avg(${albumRating.score})::float / 2`,
      ratingCount: sql<number>`count(${albumRating.score})::int`,
      recentCount: sql<number>`max(${recent.recentCount})`,
    })
    .from(recent)
    .innerJoin(album, eq(album.id, recent.albumId))
    .innerJoin(albumRating, eq(albumRating.albumId, album.id))
    .groupBy(album.id)
    .orderBy(desc(sql`max(${recent.recentCount})`), desc(sql`avg(${albumRating.score})`))
    .limit(limit);

  return withCredits(rows);
}

/**
 * Highest-rated albums among ratings given (or updated) in the last `days` days,
 * ranked by a Bayesian average of those ratings.
 */
export async function getTopRatedAlbums(days = 7, limit = 12): Promise<RankedAlbum[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_TAG);

  const n = sql`count(${albumRating.score})`;
  const weighted = sql`(sum(${albumRating.score}) + ${PRIOR_WEIGHT * PRIOR_SCORE}) / (${n} + ${PRIOR_WEIGHT})::float`;

  const rows = await db
    .select({
      ...albumColumns,
      average: sql<number>`avg(${albumRating.score})::float / 2`,
      ratingCount: sql<number>`${n}::int`,
    })
    .from(albumRating)
    .innerJoin(album, eq(album.id, albumRating.albumId))
    .where(gte(albumRating.updatedAt, sql`now() - make_interval(days => ${days})`))
    .groupBy(album.id)
    .orderBy(desc(weighted), desc(n))
    .limit(limit);

  return withCredits(rows);
}
