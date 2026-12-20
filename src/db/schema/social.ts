import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  integer,
  index,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { album, artist, track } from "./music";

// Ratings are stored as integers from 1 to 10, where each point is half a star:
// 1 = ½ star, 2 = 1 star, ..., 10 = 5 stars.

export const albumRating = pgTable(
  "album_rating",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => album.id, { onDelete: "cascade" }),
    score: smallint("score").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.albumId] }),
    index("album_rating_album_id_idx").on(t.albumId),
    check("album_rating_score_range", sql`${t.score} between 1 and 10`),
  ],
).enableRLS();

export const artistRating = pgTable(
  "artist_rating",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    artistId: uuid("artist_id")
      .notNull()
      .references(() => artist.id, { onDelete: "cascade" }),
    score: smallint("score").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.artistId] }),
    index("artist_rating_artist_id_idx").on(t.artistId),
    check("artist_rating_score_range", sql`${t.score} between 1 and 10`),
  ],
).enableRLS();

export const trackRating = pgTable(
  "track_rating",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    trackId: uuid("track_id")
      .notNull()
      .references(() => track.id, { onDelete: "cascade" }),
    score: smallint("score").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.trackId] }),
    index("track_rating_track_id_idx").on(t.trackId),
    check("track_rating_score_range", sql`${t.score} between 1 and 10`),
  ],
).enableRLS();

// One review per user per album. The star rating lives in `album_rating`.
// `body` is null for a rating-only review (a score posted without writing anything).
export const review = pgTable(
  "review",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => album.id, { onDelete: "cascade" }),
    body: text("body"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique("review_user_album_unique").on(t.userId, t.albumId),
    index("review_album_id_idx").on(t.albumId, t.createdAt),
    check("review_body_not_empty", sql`${t.body} is null or length(trim(${t.body})) > 0`),
  ],
).enableRLS();

// Likes on albums and songs: a "love it" mark, separate from the star rating.
export const albumLike = pgTable(
  "album_like",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => album.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.albumId] }),
    index("album_like_album_id_idx").on(t.albumId),
    index("album_like_created_at_idx").on(t.createdAt),
  ],
).enableRLS();

export const trackLike = pgTable(
  "track_like",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    trackId: uuid("track_id")
      .notNull()
      .references(() => track.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.trackId] }), index("track_like_track_id_idx").on(t.trackId)],
).enableRLS();

// A user's like on someone else's review. Used to rank popular reviews.
export const reviewLike = pgTable(
  "review_like",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => review.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.reviewId] }), index("review_like_review_id_idx").on(t.reviewId)],
).enableRLS();

export const follow = pgTable(
  "follow",
  {
    followerId: text("follower_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    followingId: text("following_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followingId] }),
    index("follow_following_id_idx").on(t.followingId),
    check("follow_not_self", sql`${t.followerId} <> ${t.followingId}`),
  ],
).enableRLS();

// A user's "Big 3": their three favorite albums, shown on their profile in order.
export const favoriteAlbum = pgTable(
  "favorite_album",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => album.id, { onDelete: "cascade" }),
    // 1 to 3, left to right.
    position: smallint("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.position] }),
    unique("favorite_album_user_album_unique").on(t.userId, t.albumId),
    check("favorite_album_position_range", sql`${t.position} between 1 and 3`),
  ],
).enableRLS();

// A user's three favorite songs of one album, picked from its tracklist.
export const topTrack = pgTable(
  "top_track",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => album.id, { onDelete: "cascade" }),
    trackId: uuid("track_id")
      .notNull()
      .references(() => track.id, { onDelete: "cascade" }),
    // 1 to 3, best first.
    position: smallint("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.albumId, t.position] }),
    unique("top_track_user_track_unique").on(t.userId, t.trackId),
    index("top_track_album_id_idx").on(t.albumId),
    check("top_track_position_range", sql`${t.position} between 1 and 3`),
  ],
).enableRLS();

// "Boxes": public lists of albums made by users, like Letterboxd lists.
export const box = pgTable(
  "box",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    // Ranked boxes show their albums numbered.
    ranked: boolean("ranked").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("box_user_id_idx").on(t.userId),
    index("box_updated_at_idx").on(t.updatedAt),
    check("box_title_not_empty", sql`length(trim(${t.title})) > 0`),
  ],
).enableRLS();

export const boxAlbum = pgTable(
  "box_album",
  {
    boxId: uuid("box_id")
      .notNull()
      .references(() => box.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => album.id, { onDelete: "cascade" }),
    // Order inside the box, starting at 1.
    position: integer("position").notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.boxId, t.albumId] }), index("box_album_album_id_idx").on(t.albumId)],
).enableRLS();

// Likes on boxes. Unlike other likes, box like counts are shown. Authors can't like their own.
export const boxLike = pgTable(
  "box_like",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    boxId: uuid("box_id")
      .notNull()
      .references(() => box.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.boxId] }), index("box_like_box_id_idx").on(t.boxId)],
).enableRLS();

// Comments on boxes, shown oldest first. The author or the box's owner can delete one.
export const boxComment = pgTable(
  "box_comment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    boxId: uuid("box_id")
      .notNull()
      .references(() => box.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("box_comment_box_id_created_at_idx").on(t.boxId, t.createdAt),
    index("box_comment_user_id_created_at_idx").on(t.userId, t.createdAt),
    check("box_comment_body_length", sql`length(trim(${t.body})) between 1 and 1000`),
  ],
).enableRLS();

// Listening diary: each row is one listen of an album on a day, like a Letterboxd
// diary entry. Several listens of the same album are allowed (relistens). The
// score is the user's album rating when the listen was logged, kept as it was.
export const listen = pgTable(
  "listen",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => album.id, { onDelete: "cascade" }),
    listenedOn: date("listened_on", { mode: "string" }).notNull(),
    score: smallint("score"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("listen_user_id_listened_on_idx").on(t.userId, t.listenedOn, t.createdAt),
    index("listen_album_id_idx").on(t.albumId),
    check("listen_score_range", sql`${t.score} between 1 and 10`),
    check("listen_note_length", sql`length(${t.note}) <= 500`),
  ],
).enableRLS();
