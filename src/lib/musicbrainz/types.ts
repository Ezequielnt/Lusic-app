// Subset of the MusicBrainz JSON web service (v2) types used by Lusic.
// https://musicbrainz.org/doc/MusicBrainz_API

export type MbArtistType = "Person" | "Group" | "Orchestra" | "Choir" | "Character" | "Other";
export type MbPrimaryType = "Album" | "Single" | "EP" | "Broadcast" | "Other";

export type MbArtistRef = {
  id: string;
  name: string;
  "sort-name": string;
  disambiguation?: string;
};

export type MbArtistCredit = {
  name: string;
  joinphrase?: string;
  artist: MbArtistRef;
};

export type MbReleaseGroup = {
  id: string;
  title: string;
  "primary-type"?: MbPrimaryType | null;
  "secondary-types"?: string[];
  "first-release-date"?: string;
  disambiguation?: string;
  "artist-credit"?: MbArtistCredit[];
  score?: number;
};

export type MbArtist = MbArtistRef & {
  type?: MbArtistType | null;
  country?: string | null;
  "life-span"?: { begin?: string | null; end?: string | null; ended?: boolean | null };
  score?: number;
};

export type MbReleaseGroupSearch = {
  count: number;
  offset: number;
  "release-groups": MbReleaseGroup[];
};

export type MbArtistSearch = {
  count: number;
  offset: number;
  artists: MbArtist[];
};

export type MbReleaseGroupBrowse = {
  "release-group-count": number;
  "release-group-offset": number;
  "release-groups": MbReleaseGroup[];
};

export type MbMedium = {
  position: number;
  format?: string | null;
  "track-count": number;
  tracks?: MbTrack[];
};

export type MbTrack = {
  id: string;
  number: string;
  position: number;
  title: string;
  length?: number | null;
  recording: { id: string; title: string; length?: number | null };
};

export type MbRelease = {
  id: string;
  title: string;
  status?: string | null;
  date?: string;
  country?: string | null;
  media: MbMedium[];
};

export type MbReleaseBrowse = {
  "release-count": number;
  "release-offset": number;
  releases: MbRelease[];
};

export type MbUrlRelation = { type: string; url: { resource: string } };
