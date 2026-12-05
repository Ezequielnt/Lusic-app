import type { AlbumSummary } from "@/lib/music/catalog";

const albumTypes: Record<NonNullable<AlbumSummary["type"]>, string> = {
  album: "Album",
  ep: "EP",
  single: "Single",
  broadcast: "Broadcast",
  other: "Other",
};

/** e.g. "Album", "Live album", "Compilation EP". */
export function albumTypeLabel(type: AlbumSummary["type"], secondaryTypes: string[] = []) {
  const base = type ? albumTypes[type] : null;
  const secondary = secondaryTypes[0];
  if (!secondary) return base;
  return base ? `${secondary} ${base.toLowerCase()}` : secondary;
}
