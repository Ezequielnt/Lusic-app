import type { AlbumSummary, ArtistSummary } from "@/lib/music/catalog";

const albumTypes: Record<NonNullable<AlbumSummary["type"]>, string> = {
  album: "Album",
  ep: "EP",
  single: "Single",
  broadcast: "Broadcast",
  other: "Other",
};

const artistTypes: Record<NonNullable<ArtistSummary["type"]>, string> = {
  person: "Person",
  group: "Group",
  orchestra: "Orchestra",
  choir: "Choir",
  character: "Character",
  other: "Other",
};

/** e.g. "Album", "Live album", "Compilation EP". */
export function albumTypeLabel(type: AlbumSummary["type"], secondaryTypes: string[] = []) {
  const base = type ? albumTypes[type] : null;
  const secondary = secondaryTypes[0];
  if (!secondary) return base;
  return base ? `${secondary} ${base.toLowerCase()}` : secondary;
}

export function artistTypeLabel(type: ArtistSummary["type"]) {
  return type ? artistTypes[type] : null;
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

/** ISO 3166 country code -> English name ("GB" -> "United Kingdom"). */
export function countryName(code: string | null) {
  if (!code) return null;
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code; // MusicBrainz uses a few non-ISO codes, e.g. "XW" (worldwide)
  }
}
