import "server-only";
import { sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { coverArtUrl } from "@/lib/music/cover-art";
import { RATINGS_TAG, type RankedAlbum } from "@/lib/music/discover";
import { getAlbumCredits, type Activity, type ActivityAlbum } from "./profiles";

/*
 * The community feed's algorithm. Every interaction from the last week counts
 * toward an album's trend score with a weight, and fades with age (half-life
 * about two days), so the list follows what people are into right now:
 *
 *   like 3 · written review 3 · rating 2 · added to a box 1
 *
 * Reviews are ranked like a forum front page: likes and the album's trend push
 * a review up, time pulls it down.
 */

const WINDOW_DAYS = 7;
const REVIEW_WINDOW_DAYS = 30;
/** exp(-hours / DECAY_HOURS): halves roughly every 2 days. */
const DECAY_HOURS = 72;

type AlbumTrendRow = {
  id: string;
  mbid: string;
  title: string;
  type: RankedAlbum["type"];
  secondary_types: string[];
  first_release_date: string | null;
  cover_url: string | null;
  trend: number;
  average: number | null;
  rating_count: number;
};

const decay = (column: ReturnType<typeof sql.raw>) =>
  sql`exp(-extract(epoch from (now() - ${column})) / 3600 / ${DECAY_HOURS})`;

/** Recent, weighted interactions per album (the trend score source). */
function albumEvents() {
  const since = sql`now() - make_interval(days => ${WINDOW_DAYS})`;
  return sql`
    select album_id, 3 * ${decay(sql.raw("created_at"))} as w from album_like where created_at >= ${since}
    union all
    select album_id, 3 * ${decay(sql.raw("created_at"))} from review where body is not null and created_at >= ${since}
    union all
    select album_id, 2 * ${decay(sql.raw("updated_at"))} from album_rating where updated_at >= ${since}
    union all
    select album_id, 1 * ${decay(sql.raw("added_at"))} from box_album where added_at >= ${since}`;
}

/** Albums trending this week across the whole community. */
export async function getTrendingAlbums(limit = 12): Promise<RankedAlbum[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_TAG);

  const { rows } = await db.execute<AlbumTrendRow>(sql`
    with events as (${albumEvents()}),
    trend as (select album_id, sum(w) as trend from events group by album_id order by trend desc limit ${limit})
    select a.id, a.mbid, a.title, a.type, a.secondary_types, a.first_release_date, a.cover_url,
           t.trend::float as trend,
           (select avg(score)::float / 2 from album_rating r where r.album_id = a.id) as average,
           (select count(*)::int from album_rating r where r.album_id = a.id) as rating_count
    from trend t join album a on a.id = t.album_id
    order by t.trend desc`);

  const credits = await getAlbumCredits(rows.map((row) => row.id));
  return rows.map((row) => ({
    mbid: row.mbid,
    title: row.title,
    type: row.type,
    secondaryTypes: row.secondary_types,
    year: row.first_release_date?.slice(0, 4) ?? null,
    coverUrl: row.cover_url ?? coverArtUrl(row.mbid),
    artists: credits.get(row.id) ?? [],
    average: row.average ?? 0,
    ratingCount: row.rating_count,
  }));
}

export type TrendingTrack = { id: string; title: string; lengthMs: number | null; album: ActivityAlbum };

/** Songs trending this week: likes (3) and high ratings (1), fading with age. */
export async function getTrendingTracks(limit = 10): Promise<TrendingTrack[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_TAG);

  const since = sql`now() - make_interval(days => ${WINDOW_DAYS})`;
  const { rows } = await db.execute<{
    id: string;
    title: string;
    length_ms: number | null;
    album_id: string;
    mbid: string;
    album_title: string;
    first_release_date: string | null;
    cover_url: string | null;
  }>(sql`
    with events as (
      select track_id, 3 * ${decay(sql.raw("created_at"))} as w from track_like where created_at >= ${since}
      union all
      select track_id, 1 * ${decay(sql.raw("updated_at"))} from track_rating where score >= 8 and updated_at >= ${since}
    ),
    trend as (select track_id, sum(w) as trend from events group by track_id order by trend desc limit ${limit})
    select t.id, t.title, t.length_ms, a.id as album_id, a.mbid, a.title as album_title, a.first_release_date, a.cover_url
    from trend x join track t on t.id = x.track_id join album a on a.id = t.album_id
    order by x.trend desc`);

  const credits = await getAlbumCredits([...new Set(rows.map((row) => row.album_id))]);
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    lengthMs: row.length_ms,
    album: {
      mbid: row.mbid,
      title: row.album_title,
      year: row.first_release_date?.slice(0, 4) ?? null,
      coverUrl: row.cover_url ?? coverArtUrl(row.mbid),
      artists: credits.get(row.album_id) ?? [],
    },
  }));
}

type ReviewRow = {
  review_id: string;
  body: string;
  at: Date;
  score: number | null;
  liked_album: boolean;
  user_id: string;
  name: string;
  username: string | null;
  album_id: string;
  mbid: string;
  title: string;
  first_release_date: string | null;
  cover_url: string | null;
};

/**
 * Written reviews from the last month, ranked by
 *   (1 + 2·likes + album trend [capped at 10] / 2 + 0.5 if it's a long read) / (hours + 2)^1.2
 * Cached for everyone; the caller drops the viewer's own reviews.
 */
export async function getTrendingReviews(limit = 40): Promise<Extract<Activity, { kind: "review" }>[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(RATINGS_TAG);

  const { rows } = await db.execute<ReviewRow>(sql`
    with events as (${albumEvents()}),
    album_trend as (select album_id, sum(w) as trend from events group by album_id)
    select r.id as review_id, r.body, r.created_at as at, ar.score,
           exists (select 1 from album_like l where l.user_id = r.user_id and l.album_id = r.album_id) as liked_album,
           u.id as user_id, u.name, u.username,
           a.id as album_id, a.mbid, a.title, a.first_release_date, a.cover_url
    from review r
    join "user" u on u.id = r.user_id
    join album a on a.id = r.album_id
    left join album_rating ar on ar.user_id = r.user_id and ar.album_id = r.album_id
    left join album_trend t on t.album_id = r.album_id
    where r.body is not null and r.created_at >= now() - make_interval(days => ${REVIEW_WINDOW_DAYS})
    order by (
      1
      + 2 * (select count(*) from review_like rl where rl.review_id = r.id)
      + least(coalesce(t.trend, 0), 10) / 2
      + case when length(r.body) >= 280 then 0.5 else 0 end
    ) / power(extract(epoch from (now() - r.created_at)) / 3600 + 2, 1.2) desc
    limit ${limit}`);

  const credits = await getAlbumCredits([...new Set(rows.map((row) => row.album_id))]);
  return rows.map((row) => ({
    kind: "review" as const,
    at: new Date(row.at),
    user: { id: row.user_id, name: row.name, username: row.username },
    album: {
      mbid: row.mbid,
      title: row.title,
      year: row.first_release_date?.slice(0, 4) ?? null,
      coverUrl: row.cover_url ?? coverArtUrl(row.mbid),
      artists: credits.get(row.album_id) ?? [],
    },
    score: row.score,
    likedAlbum: row.liked_album,
    body: row.body,
    reviewId: row.review_id,
  }));
}
