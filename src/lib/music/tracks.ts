import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { album, topTrack, track, trackRating } from "@/db/schema";
import * as mb from "@/lib/musicbrainz/client";
import type { MbRelease } from "@/lib/musicbrainz/types";

export type Track = {
  id: string;
  position: number;
  disc: number;
  number: string;
  title: string;
  lengthMs: number | null;
};

// Formats that usually carry the standard tracklist, best first.
const PREFERRED_FORMATS = ["Digital Media", "CD"];
// Worldwide / Europe / US / UK editions before regional ones (which often add bonus tracks).
const PREFERRED_COUNTRIES = ["XW", "XE", "US", "GB"];

const trackCount = (release: MbRelease) => release.media.reduce((sum, medium) => sum + medium["track-count"], 0);

function rank(list: string[], value: string | null | undefined) {
  const index = value ? list.indexOf(value) : -1;
  return index === -1 ? list.length : index;
}

/**
 * Picks the edition that best represents an album: official editions only (unless
 * there are none, as with bootleg-only albums), then the most common track count (the standard one, not deluxe or bonus-track versions),
 * then CD/digital, then worldwide editions, then the earliest.
 */
export function pickStandardRelease(releases: MbRelease[]): MbRelease | null {
  const official = releases.filter((release) => release.status === "Official");
  const withTracks = (official.length > 0 ? official : releases).filter((release) => trackCount(release) > 0);
  if (withTracks.length === 0) return null;

  const frequency = new Map<number, number>();
  for (const release of withTracks) {
    frequency.set(trackCount(release), (frequency.get(trackCount(release)) ?? 0) + 1);
  }
  // Ties go to the shorter tracklist: bonus tracks are added, rarely removed.
  const [standardCount] = [...frequency].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];

  return withTracks
    .filter((release) => trackCount(release) === standardCount)
    .sort(
      (a, b) =>
        rank(PREFERRED_FORMATS, a.media[0]?.format) - rank(PREFERRED_FORMATS, b.media[0]?.format) ||
        rank(PREFERRED_COUNTRIES, a.country) - rank(PREFERRED_COUNTRIES, b.country) ||
        (a.date || "9999").localeCompare(b.date || "9999"),
    )[0];
}

async function storedTracks(albumId: string): Promise<Track[]> {
  return db
    .select({
      id: track.id,
      position: track.position,
      disc: track.disc,
      number: track.number,
      title: track.title,
      lengthMs: track.lengthMs,
    })
    .from(track)
    .where(eq(track.albumId, albumId))
    .orderBy(asc(track.position));
}

/**
 * The album's tracklist, fetched from MusicBrainz the first time (two requests)
 * and stored for good. Returns an empty list if MusicBrainz has no tracklist yet.
 */
export const getAlbumTracks = cache(async (albumId: string, albumMbid: string): Promise<Track[]> => {
  const row = await db.query.album.findFirst({
    where: eq(album.id, albumId),
    columns: { tracksSyncedAt: true },
  });
  if (row?.tracksSyncedAt) return storedTracks(albumId);

  const chosen = pickStandardRelease(await mb.getReleaseGroupReleases(albumMbid));
  const release = chosen ? await mb.getReleaseWithTracks(chosen.id) : null;

  const rows = (release?.media ?? []).flatMap((medium) =>
    (medium.tracks ?? []).map((t) => ({
      recordingMbid: t.recording.id,
      disc: medium.position,
      number: t.number,
      title: t.title,
      lengthMs: t.length ?? t.recording.length ?? null,
    })),
  );

  await db.transaction(async (tx) => {
    // Another request may have stored them in the meantime.
    const existing = await tx.query.album.findFirst({
      where: eq(album.id, albumId),
      columns: { tracksSyncedAt: true },
    });
    // No tracklist yet (MusicBrainz may add one later): try again on the next visit.
    if (existing?.tracksSyncedAt || rows.length === 0) return;
    await tx.insert(track).values(rows.map((r, i) => ({ ...r, albumId, position: i + 1 })));
    await tx
      .update(album)
      .set({ releaseMbid: release?.id ?? null, tracksSyncedAt: new Date() })
      .where(eq(album.id, albumId));
  });

  return storedTracks(albumId);
});

// ---------- Track ratings ----------

export type TrackRatingSummary = {
  /** trackId -> community average (1–10 scale) and number of ratings. */
  byTrack: Map<string, { average: number; count: number }>;
  /** Average of the rated tracks' averages, in stars (0.5–5), so every song weighs the same. */
  trackAverage: number | null;
  ratedTracks: number;
};

export async function getAlbumTrackRatings(albumId: string): Promise<TrackRatingSummary> {
  const rows = await db
    .select({
      trackId: trackRating.trackId,
      average: sql<number>`avg(${trackRating.score})::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(trackRating)
    .innerJoin(track, eq(track.id, trackRating.trackId))
    .where(eq(track.albumId, albumId))
    .groupBy(trackRating.trackId);

  const byTrack = new Map(rows.map((row) => [row.trackId, { average: row.average, count: row.count }]));
  const trackAverage =
    rows.length > 0 ? rows.reduce((sum, row) => sum + row.average, 0) / rows.length / 2 : null;
  return { byTrack, trackAverage, ratedTracks: rows.length };
}

export async function countAlbumTracks(albumId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(track)
    .where(eq(track.albumId, albumId));
  return row?.count ?? 0;
}

/** trackId -> the user's score (1–10) for every track they rated on this album. */
export async function getUserTrackRatings(userId: string, albumId: string) {
  const rows = await db
    .select({ trackId: trackRating.trackId, score: trackRating.score })
    .from(trackRating)
    .innerJoin(track, eq(track.id, trackRating.trackId))
    .where(and(eq(trackRating.userId, userId), eq(track.albumId, albumId)));
  return new Map(rows.map((row) => [row.trackId, row.score]));
}

// ---------- Top 3 songs ----------

export const TOP_TRACKS_SIZE = 3;
export type TopTrack = { trackId: string; title: string; position: number };

/** The user's top 3 songs of an album, best first. */
export async function getUserTopTracks(userId: string, albumId: string): Promise<TopTrack[]> {
  return db
    .select({ trackId: topTrack.trackId, title: track.title, position: topTrack.position })
    .from(topTrack)
    .innerJoin(track, eq(track.id, topTrack.trackId))
    .where(and(eq(topTrack.userId, userId), eq(topTrack.albumId, albumId)))
    .orderBy(asc(topTrack.position));
}

export function formatLength(ms: number | null) {
  if (!ms) return null;
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
