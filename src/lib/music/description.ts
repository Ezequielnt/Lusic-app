import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { album, artist } from "@/db/schema";
import * as mb from "@/lib/musicbrainz/client";

// Descriptions come from the English Wikipedia summary of an album or artist, found through
// the Wikidata link that MusicBrainz keeps (the same thing musicbrainz.org shows).
// Wikipedia text is CC BY-SA 4.0: the UI credits it and links to the article.

const STALE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 8000;
const USER_AGENT =
  process.env.MUSICBRAINZ_USER_AGENT || "Lusic/0.1 ( https://github.com/Ezequielnt/Lusic-app )";

export type WikiDescription = { text: string; url: string };
type Kind = "album" | "artist";

async function getJson<T>(url: string): Promise<T | null> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Request failed: ${response.status} ${new URL(url).hostname}`);
  return (await response.json()) as T;
}

/** English Wikipedia article title for a release group or artist, via its Wikidata or Wikipedia link. */
async function findWikipediaTitle(kind: Kind, mbid: string): Promise<string | null> {
  const relations = kind === "album" ? await mb.getReleaseGroupUrls(mbid) : await mb.getArtistUrls(mbid);

  const wikipedia = relations.find(
    (rel) => rel.type === "wikipedia" && rel.url.resource.startsWith("https://en.wikipedia.org/wiki/"),
  );
  if (wikipedia) return decodeURIComponent(wikipedia.url.resource.split("/wiki/")[1]);

  const wikidata = relations.find((rel) => rel.type === "wikidata");
  const qid = wikidata?.url.resource.match(/Q\d+$/)?.[0];
  if (!qid) return null;

  const data = await getJson<{ entities?: Record<string, { sitelinks?: { enwiki?: { title: string } } }> }>(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=sitelinks&sitefilter=enwiki&format=json`,
  );
  return data?.entities?.[qid]?.sitelinks?.enwiki?.title ?? null;
}

async function fetchDescription(kind: Kind, mbid: string): Promise<WikiDescription | null> {
  const title = await findWikipediaTitle(kind, mbid);
  if (!title) return null;

  const summary = await getJson<{ type: string; extract?: string; content_urls?: { desktop: { page: string } } }>(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replaceAll(" ", "_"))}`,
  );
  if (!summary || summary.type !== "standard" || !summary.extract?.trim()) return null;
  return {
    text: summary.extract.trim(),
    url: summary.content_urls?.desktop.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
  };
}

/**
 * The Wikipedia summary of an album or artist, fetched the first time and refreshed
 * monthly. Returns null when there is none. On network errors it keeps the stored copy.
 */
async function getDescription(kind: Kind, id: string, mbid: string): Promise<WikiDescription | null> {
  const table = kind === "album" ? album : artist;
  const [row] = await db
    .select({ text: table.description, url: table.descriptionUrl, syncedAt: table.descriptionSyncedAt })
    .from(table)
    .where(eq(table.id, id));
  const stored = row?.text && row.url ? { text: row.text, url: row.url } : null;
  if (row?.syncedAt && Date.now() - row.syncedAt.getTime() < STALE_AFTER_MS) return stored;

  let fresh: WikiDescription | null;
  try {
    fresh = await fetchDescription(kind, mbid);
  } catch {
    return stored; // try again on a later visit
  }

  await db
    .update(table)
    .set({ description: fresh?.text ?? null, descriptionUrl: fresh?.url ?? null, descriptionSyncedAt: new Date() })
    .where(eq(table.id, id));
  return fresh;
}

export const getAlbumDescription = (albumId: string, mbid: string) => getDescription("album", albumId, mbid);
export const getArtistDescription = (artistId: string, mbid: string) => getDescription("artist", artistId, mbid);
