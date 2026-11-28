import "server-only";
import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { cacheLife } from "next/cache";
import { cache } from "react";
import { db } from "@/db";
import { album, albumArtist, artist } from "@/db/schema";
import * as mb from "@/lib/musicbrainz/client";
import { coverArtUrl } from "./cover-art";
import type { MbArtist, MbArtistCredit, MbReleaseGroup } from "@/lib/musicbrainz/types";

// Cached MusicBrainz data is refreshed after this long.
const STALE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

// How many recent covers to offer as an artist's picture.
const ARTIST_IMAGE_CANDIDATES = 3;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type AlbumType = (typeof album.$inferSelect)["type"];
type ArtistType = (typeof artist.$inferSelect)["type"];

export type CreditedArtist = { mbid: string; name: string; joinPhrase: string };

export type AlbumSummary = {
  mbid: string;
  title: string;
  type: AlbumType;
  secondaryTypes: string[];
  year: string | null;
  coverUrl: string;
  artists: CreditedArtist[];
};

export type ArtistSummary = {
  mbid: string;
  name: string;
  type: ArtistType;
  country: string | null;
  disambiguation: string | null;
  /**
   * Release groups whose covers can stand in for an artist photo, newest
   * first. The UI tries them in order, since not every release has a cover.
   */
  imageMbids: string[];
};

export type AlbumDetail = AlbumSummary & { id: string; firstReleaseDate: string | null };

export type ArtistDetail = ArtistSummary & {
  id: string;
  albums: Omit<AlbumSummary, "artists">[];
};

// ---------- Helpers ----------

const MBID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isMbid(value: string) {
  return MBID_PATTERN.test(value);
}

export { coverArtUrl };

function yearOf(date: string | null | undefined) {
  return date ? date.slice(0, 4) : null;
}

function isStale(syncedAt: Date | null) {
  return !syncedAt || Date.now() - syncedAt.getTime() > STALE_AFTER_MS;
}

function toAlbumType(type: MbReleaseGroup["primary-type"]): AlbumType {
  switch (type) {
    case "Album":
      return "album";
    case "EP":
      return "ep";
    case "Single":
      return "single";
    case "Broadcast":
      return "broadcast";
    case "Other":
      return "other";
    default:
      return null;
  }
}

function toArtistType(type: MbArtist["type"]): ArtistType {
  switch (type) {
    case "Person":
      return "person";
    case "Group":
      return "group";
    case "Orchestra":
      return "orchestra";
    case "Choir":
      return "choir";
    case "Character":
      return "character";
    case "Other":
      return "other";
    default:
      return null;
  }
}

function toCredits(credits: MbArtistCredit[] | undefined): CreditedArtist[] {
  return (credits ?? []).map((credit) => ({
    mbid: credit.artist.id,
    name: credit.name || credit.artist.name,
    joinPhrase: credit.joinphrase ?? "",
  }));
}

function summarizeReleaseGroup(rg: MbReleaseGroup): AlbumSummary {
  return {
    mbid: rg.id,
    title: rg.title,
    type: toAlbumType(rg["primary-type"]),
    secondaryTypes: rg["secondary-types"] ?? [],
    year: yearOf(rg["first-release-date"]),
    coverUrl: coverArtUrl(rg.id),
    artists: toCredits(rg["artist-credit"]),
  };
}

function summarizeArtist(a: MbArtist): ArtistSummary {
  return {
    mbid: a.id,
    name: a.name,
    type: toArtistType(a.type),
    country: a.country ?? null,
    disambiguation: a.disambiguation || null,
    imageMbids: [],
  };
}

/** Newest-first release group mbids, undated ones last. */
function newestFirst(releases: { mbid: string; date: string | null | undefined }[]) {
  return [...releases]
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
    .slice(0, ARTIST_IMAGE_CANDIDATES)
    .map((release) => release.mbid);
}

type ArtistReleases = { imageMbids: string[]; releaseCount: number };
type Release = { mbid: string; date: string | null | undefined };

function summarizeReleases(byArtist: Map<string, Release[]>) {
  const result = new Map<string, ArtistReleases>();
  for (const [mbid, releases] of byArtist) {
    result.set(mbid, { imageMbids: newestFirst(releases), releaseCount: releases.length });
  }
  return result;
}

/** Recent covers and release counts for artists whose discography is stored locally. */
async function storedArtistReleases(artistMbids: string[]) {
  if (artistMbids.length === 0) return new Map<string, ArtistReleases>();

  const rows = await db
    .select({ artistMbid: artist.mbid, albumMbid: album.mbid, date: album.firstReleaseDate })
    .from(albumArtist)
    .innerJoin(artist, eq(artist.id, albumArtist.artistId))
    .innerJoin(album, eq(album.id, albumArtist.albumId))
    .where(and(inArray(artist.mbid, artistMbids), isNotNull(artist.syncedAt)));

  const byArtist = new Map<string, Release[]>();
  for (const row of rows) {
    byArtist.set(row.artistMbid, [...(byArtist.get(row.artistMbid) ?? []), { mbid: row.albumMbid, date: row.date }]);
  }
  return summarizeReleases(byArtist);
}

/** Recent covers and release counts for other artists, from one MusicBrainz search. Best effort. */
async function searchedArtistReleases(artistMbids: string[]) {
  if (artistMbids.length === 0) return new Map<string, ArtistReleases>();

  let releaseGroups: MbReleaseGroup[];
  try {
    releaseGroups = await mb.searchReleaseGroupsByArtists(artistMbids);
  } catch {
    return new Map<string, ArtistReleases>(); // Artists simply keep their initials.
  }

  const wanted = new Set(artistMbids);
  const byArtist = new Map<string, Release[]>();
  for (const rg of releaseGroups) {
    for (const credit of rg["artist-credit"] ?? []) {
      if (!wanted.has(credit.artist.id)) continue;
      byArtist.set(credit.artist.id, [
        ...(byArtist.get(credit.artist.id) ?? []),
        { mbid: rg.id, date: rg["first-release-date"] },
      ]);
    }
  }
  return summarizeReleases(byArtist);
}

// ---------- Search (live, cached in memory for a few hours) ----------

/** How many results a search loads; the page reveals them 10 at a time. */
export const SEARCH_RESULT_LIMIT = 50;

export async function searchAlbums(query: string): Promise<AlbumSummary[]> {
  "use cache";
  cacheLife("hours");
  const results = await mb.searchReleaseGroups(query, SEARCH_RESULT_LIMIT);
  return results.map(summarizeReleaseGroup);
}

/**
 * Artists matching `query`, best matches first. MusicBrainz has no popularity
 * data, so among equally good matches, artists with more albums/EPs come first.
 */
export async function searchArtists(query: string): Promise<ArtistSummary[]> {
  "use cache";
  cacheLife("hours");
  const results = await mb.searchArtists(query, SEARCH_RESULT_LIMIT);
  const mbids = results.map((a) => a.id);

  // Prefer full local discographies; ask MusicBrainz only about the rest.
  const stored = await storedArtistReleases(mbids);
  const searched = await searchedArtistReleases(mbids.filter((mbid) => !stored.has(mbid)));
  const releasesOf = (mbid: string) => stored.get(mbid) ?? searched.get(mbid);

  return results
    .map((result, position) => ({ result, position, releases: releasesOf(result.id) }))
    .sort(
      (a, b) =>
        (b.result.score ?? 0) - (a.result.score ?? 0) ||
        (b.releases?.releaseCount ?? 0) - (a.releases?.releaseCount ?? 0) ||
        a.position - b.position,
    )
    .map(({ result, releases }) => ({ ...summarizeArtist(result), imageMbids: releases?.imageMbids ?? [] }));
}

// ---------- Persistence ----------

/** Inserts or updates the artists credited on the given release groups. Returns mbid -> id. */
async function upsertCreditedArtists(tx: Tx, releaseGroups: MbReleaseGroup[]) {
  const refs = new Map<string, MbArtistCredit["artist"]>();
  for (const rg of releaseGroups) {
    for (const credit of rg["artist-credit"] ?? []) refs.set(credit.artist.id, credit.artist);
  }
  if (refs.size === 0) return new Map<string, string>();

  const rows = await tx
    .insert(artist)
    .values(
      [...refs.values()].map((ref) => ({
        mbid: ref.id,
        name: ref.name,
        sortName: ref["sort-name"],
        disambiguation: ref.disambiguation || null,
      })),
    )
    .onConflictDoUpdate({
      target: artist.mbid,
      set: {
        name: sql`excluded.name`,
        sortName: sql`excluded.sort_name`,
        disambiguation: sql`excluded.disambiguation`,
      },
    })
    .returning({ id: artist.id, mbid: artist.mbid });

  return new Map(rows.map((row) => [row.mbid, row.id]));
}

/** Inserts or updates release groups as albums, together with their artist credits. */
async function upsertReleaseGroups(tx: Tx, releaseGroups: MbReleaseGroup[]) {
  if (releaseGroups.length === 0) return;
  const unique = [...new Map(releaseGroups.map((rg) => [rg.id, rg])).values()];
  const artistIds = await upsertCreditedArtists(tx, unique);

  const albums = await tx
    .insert(album)
    .values(
      unique.map((rg) => ({
        mbid: rg.id,
        title: rg.title,
        type: toAlbumType(rg["primary-type"]),
        secondaryTypes: rg["secondary-types"] ?? [],
        firstReleaseDate: rg["first-release-date"] || null,
        coverUrl: coverArtUrl(rg.id),
      })),
    )
    .onConflictDoUpdate({
      target: album.mbid,
      set: {
        title: sql`excluded.title`,
        type: sql`excluded.type`,
        secondaryTypes: sql`excluded.secondary_types`,
        firstReleaseDate: sql`excluded.first_release_date`,
        coverUrl: sql`excluded.cover_url`,
        syncedAt: sql`now()`,
      },
    })
    .returning({ id: album.id, mbid: album.mbid });

  const albumIds = new Map(albums.map((row) => [row.mbid, row.id]));
  await tx.delete(albumArtist).where(inArray(albumArtist.albumId, [...albumIds.values()]));

  const credits = unique.flatMap((rg) => {
    const seen = new Set<string>();
    return (rg["artist-credit"] ?? []).flatMap((credit, position) => {
      if (seen.has(credit.artist.id)) return [];
      seen.add(credit.artist.id);
      return [
        {
          albumId: albumIds.get(rg.id)!,
          artistId: artistIds.get(credit.artist.id)!,
          position,
          joinPhrase: credit.joinphrase ?? "",
        },
      ];
    });
  });
  if (credits.length > 0) await tx.insert(albumArtist).values(credits);
}

// ---------- Albums ----------

async function findAlbum(mbid: string) {
  const row = await db.query.album.findFirst({
    where: eq(album.mbid, mbid),
    with: {
      artists: {
        orderBy: asc(albumArtist.position),
        with: { artist: { columns: { mbid: true, name: true } } },
      },
    },
  });
  if (!row) return null;

  const detail: AlbumDetail & { syncedAt: Date } = {
    id: row.id,
    mbid: row.mbid,
    title: row.title,
    type: row.type,
    secondaryTypes: row.secondaryTypes,
    firstReleaseDate: row.firstReleaseDate,
    year: yearOf(row.firstReleaseDate),
    coverUrl: row.coverUrl ?? coverArtUrl(row.mbid),
    artists: row.artists.map((credit) => ({
      mbid: credit.artist.mbid,
      name: credit.artist.name,
      joinPhrase: credit.joinPhrase,
    })),
    syncedAt: row.syncedAt,
  };
  return detail;
}

/**
 * Returns an album by its MusicBrainz release group ID, fetching it from
 * MusicBrainz the first time (or when the cached copy is stale).
 */
export const getAlbum = cache(async (mbid: string): Promise<AlbumDetail | null> => {
  const cached = await findAlbum(mbid);
  if (cached && !isStale(cached.syncedAt)) return cached;

  try {
    const rg = await mb.getReleaseGroup(mbid);
    if (!rg) return cached;
    await db.transaction((tx) => upsertReleaseGroups(tx, [rg]));
    return findAlbum(mbid);
  } catch (error) {
    // MusicBrainz is unavailable: serve the stale copy if we have one.
    if (cached) return cached;
    throw error;
  }
});

// ---------- Artists ----------

async function findArtist(mbid: string): Promise<(ArtistDetail & { syncedAt: Date | null }) | null> {
  const row = await db.query.artist.findFirst({ where: eq(artist.mbid, mbid) });
  if (!row) return null;

  const albums = await db
    .select({
      mbid: album.mbid,
      title: album.title,
      type: album.type,
      secondaryTypes: album.secondaryTypes,
      firstReleaseDate: album.firstReleaseDate,
      coverUrl: album.coverUrl,
    })
    .from(albumArtist)
    .innerJoin(album, eq(album.id, albumArtist.albumId))
    .where(eq(albumArtist.artistId, row.id))
    .orderBy(sql`${album.firstReleaseDate} desc nulls last`, asc(album.title));

  return {
    id: row.id,
    mbid: row.mbid,
    name: row.name,
    type: row.type,
    country: row.country,
    disambiguation: row.disambiguation,
    imageMbids: albums.slice(0, ARTIST_IMAGE_CANDIDATES).map((a) => a.mbid),
    syncedAt: row.syncedAt,
    albums: albums.map(({ firstReleaseDate, coverUrl, ...rest }) => ({
      ...rest,
      year: yearOf(firstReleaseDate),
      coverUrl: coverUrl ?? coverArtUrl(rest.mbid),
    })),
  };
}

/**
 * Returns an artist and their albums/EPs, fetching them from MusicBrainz the
 * first time (or when the cached copy is stale). Deduplicated per request.
 */
export const getArtist = cache(async (mbid: string): Promise<ArtistDetail | null> => {
  const cached = await findArtist(mbid);
  if (cached && !isStale(cached.syncedAt)) return cached;

  try {
    const details = await mb.getArtist(mbid);
    if (!details) return cached;
    const releaseGroups = await mb.getArtistReleaseGroups(mbid);

    await db.transaction(async (tx) => {
      await tx
        .insert(artist)
        .values({
          mbid: details.id,
          name: details.name,
          sortName: details["sort-name"],
          type: toArtistType(details.type),
          country: details.country ?? null,
          disambiguation: details.disambiguation || null,
          syncedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: artist.mbid,
          set: {
            name: sql`excluded.name`,
            sortName: sql`excluded.sort_name`,
            type: sql`excluded.type`,
            country: sql`excluded.country`,
            disambiguation: sql`excluded.disambiguation`,
            syncedAt: sql`excluded.synced_at`,
          },
        });
      await upsertReleaseGroups(tx, releaseGroups);
    });
    return findArtist(mbid);
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
});
