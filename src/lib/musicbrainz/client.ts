import "server-only";
import type {
  MbArtist,
  MbArtistSearch,
  MbRelease,
  MbUrlRelation,
  MbReleaseBrowse,
  MbReleaseGroup,
  MbReleaseGroupBrowse,
  MbReleaseGroupSearch,
} from "./types";

const BASE_URL = "https://musicbrainz.org/ws/2";
const USER_AGENT =
  process.env.MUSICBRAINZ_USER_AGENT || "Lusic/0.1 ( https://github.com/Ezequielnt/Lusic-app )";

// MusicBrainz allows ~1 request per second per client. Requests are queued
// through a single chain so this process never exceeds that rate.
const MIN_INTERVAL_MS = 1100;
const MAX_RETRIES = 3;
const TIMEOUT_MS = 10_000;

const state = globalThis as unknown as { mbQueue?: Promise<unknown>; mbLastRequestAt?: number };

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function schedule<T>(task: () => Promise<T>): Promise<T> {
  const run = (state.mbQueue ?? Promise.resolve()).then(async () => {
    const wait = (state.mbLastRequestAt ?? 0) + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);
    state.mbLastRequestAt = Date.now();
    return task();
  });
  state.mbQueue = run.catch(() => undefined);
  return run;
}

export class MusicBrainzError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "MusicBrainzError";
  }
}

/** Fetches a MusicBrainz resource. Returns null on 404. */
async function mbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const url = new URL(`${BASE_URL}/${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set("fmt", "json");

  for (let attempt = 0; ; attempt++) {
    const response = await schedule(() =>
      fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
    );

    if (response.ok) return (await response.json()) as T;
    if (response.status === 404) return null;

    // 503 = rate limited / busy: back off and retry.
    if (response.status === 503 && attempt < MAX_RETRIES) {
      await sleep(1000 * 2 ** attempt);
      continue;
    }
    throw new MusicBrainzError(
      `MusicBrainz request failed: ${response.status} ${url.pathname}`,
      response.status,
    );
  }
}

/** Escapes Lucene special characters so user input is searched literally. */
function escapeLucene(input: string) {
  return input.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, "\\$&");
}

export async function searchReleaseGroups(query: string, limit = 25) {
  const q = `(${escapeLucene(query)}) AND (primarytype:album OR primarytype:ep)`;
  const data = await mbFetch<MbReleaseGroupSearch>("release-group", { query: q, limit: String(limit) });
  return data?.["release-groups"] ?? [];
}

export async function searchArtists(query: string, limit = 25) {
  const data = await mbFetch<MbArtistSearch>("artist", {
    query: escapeLucene(query),
    limit: String(limit),
  });
  return data?.artists ?? [];
}

/**
 * Albums and EPs credited to any of the given artists, in one request.
 * Returns at most `limit` results (not sorted by date), so very prolific
 * artists can crowd out others; callers treat the result as best effort.
 */
export async function searchReleaseGroupsByArtists(artistMbids: string[], limit = 100) {
  if (artistMbids.length === 0) return [];
  const q = `arid:(${artistMbids.join(" OR ")}) AND (primarytype:album OR primarytype:ep)`;
  const data = await mbFetch<MbReleaseGroupSearch>("release-group", { query: q, limit: String(limit) });
  return data?.["release-groups"] ?? [];
}

export function getReleaseGroup(mbid: string) {
  return mbFetch<MbReleaseGroup>(`release-group/${mbid}`, { inc: "artist-credits" });
}

export function getArtist(mbid: string) {
  return mbFetch<MbArtist>(`artist/${mbid}`);
}

/** Albums and EPs credited to an artist (up to `max` entries). */
export async function getArtistReleaseGroups(mbid: string, max = 200) {
  const pageSize = 100;
  const releaseGroups: MbReleaseGroup[] = [];

  for (let offset = 0; offset < max; offset += pageSize) {
    const page = await mbFetch<MbReleaseGroupBrowse>("release-group", {
      artist: mbid,
      type: "album|ep",
      inc: "artist-credits",
      limit: String(pageSize),
      offset: String(offset),
    });
    if (!page) break;
    releaseGroups.push(...page["release-groups"]);
    if (offset + pageSize >= page["release-group-count"]) break;
  }
  return releaseGroups;
}

/** Editions of a release group (any status), with their media (formats and track counts). */
export async function getReleaseGroupReleases(releaseGroupMbid: string) {
  const data = await mbFetch<MbReleaseBrowse>("release", {
    "release-group": releaseGroupMbid,
    inc: "media",
    limit: "100",
  });
  return data?.releases ?? [];
}

/** One edition with its full tracklist. */
export function getReleaseWithTracks(releaseMbid: string) {
  return mbFetch<MbRelease>(`release/${releaseMbid}`, { inc: "recordings" });
}

/** Links attached to a release group (Wikidata, Wikipedia, reviews…). */
export async function getReleaseGroupUrls(mbid: string) {
  const data = await mbFetch<{ relations?: MbUrlRelation[] }>(`release-group/${mbid}`, { inc: "url-rels" });
  return data?.relations ?? [];
}

/** Links attached to an artist (Wikidata, Wikipedia, official site…). */
export async function getArtistUrls(mbid: string) {
  const data = await mbFetch<{ relations?: MbUrlRelation[] }>(`artist/${mbid}`, { inc: "url-rels" });
  return data?.relations ?? [];
}
