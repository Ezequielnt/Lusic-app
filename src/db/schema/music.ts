import {
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

// Local cache of MusicBrainz data. Rows are created the first time an artist
// or album is looked up, and refreshed periodically using `syncedAt`.
// "Albums" map to MusicBrainz *release groups* (one entry per album,
// regardless of how many editions/pressings exist).

export const artistType = pgEnum("artist_type", [
  "person",
  "group",
  "orchestra",
  "choir",
  "character",
  "other",
]);

export const albumType = pgEnum("album_type", [
  "album",
  "single",
  "ep",
  "broadcast",
  "other",
]);

export const artist = pgTable(
  "artist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mbid: uuid("mbid").notNull().unique(),
    name: text("name").notNull(),
    sortName: text("sort_name").notNull(),
    type: artistType("type"),
    country: text("country"),
    disambiguation: text("disambiguation"),
    imageUrl: text("image_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    // Null until the full artist (details + discography) has been fetched.
    // Artists first seen in an album's credits only have partial data.
    syncedAt: timestamp("synced_at", { withTimezone: true }),
    // Short Wikipedia biography (CC BY-SA), found the same way as album descriptions.
    description: text("description"),
    descriptionUrl: text("description_url"),
    descriptionSyncedAt: timestamp("description_synced_at", { withTimezone: true }),
  },
  (t) => [index("artist_name_idx").on(t.name)],
).enableRLS();

export const album = pgTable(
  "album",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mbid: uuid("mbid").notNull().unique(),
    title: text("title").notNull(),
    type: albumType("type"),
    secondaryTypes: text("secondary_types").array().notNull().default([]),
    // MusicBrainz dates can be partial: "1997", "1997-05" or "1997-05-21"
    firstReleaseDate: text("first_release_date"),
    coverUrl: text("cover_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
    // The edition (MusicBrainz release) whose tracklist is shown. Null until the
    // tracks are fetched. Tracklists are fetched once and not refreshed, so track
    // ratings never end up pointing at a different song.
    releaseMbid: uuid("release_mbid"),
    tracksSyncedAt: timestamp("tracks_synced_at", { withTimezone: true }),
    // Short summary from Wikipedia (CC BY-SA), found through the album's Wikidata link
    // on MusicBrainz. Null when there is none; descriptionSyncedAt says when we looked.
    description: text("description"),
    descriptionUrl: text("description_url"),
    descriptionSyncedAt: timestamp("description_synced_at", { withTimezone: true }),
  },
  (t) => [index("album_title_idx").on(t.title)],
).enableRLS();

// Artist credits: an album can be credited to several artists
// (e.g. "Artist A feat. Artist B").
export const albumArtist = pgTable(
  "album_artist",
  {
    albumId: uuid("album_id")
      .notNull()
      .references(() => album.id, { onDelete: "cascade" }),
    artistId: uuid("artist_id")
      .notNull()
      .references(() => artist.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    joinPhrase: text("join_phrase").notNull().default(""),
  },
  (t) => [
    primaryKey({ columns: [t.albumId, t.artistId] }),
    index("album_artist_artist_id_idx").on(t.artistId),
  ],
).enableRLS();

// Songs on an album, from one representative edition (see album.releaseMbid).
export const track = pgTable(
  "track",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    albumId: uuid("album_id")
      .notNull()
      .references(() => album.id, { onDelete: "cascade" }),
    // MusicBrainz recording: the same song on any edition shares it.
    recordingMbid: uuid("recording_mbid").notNull(),
    // Order across the whole album, starting at 1.
    position: integer("position").notNull(),
    disc: integer("disc").notNull().default(1),
    // The number printed on the release ("1", "A1"…).
    number: text("number").notNull(),
    title: text("title").notNull(),
    lengthMs: integer("length_ms"),
  },
  (t) => [unique("track_album_position_unique").on(t.albumId, t.position)],
).enableRLS();
