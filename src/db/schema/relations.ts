import { relations } from "drizzle-orm";
import { user } from "./auth";
import { album, albumArtist, artist } from "./music";
import { albumRating, artistRating, follow, review } from "./social";

export const artistRelations = relations(artist, ({ many }) => ({
  albums: many(albumArtist),
  ratings: many(artistRating),
}));

export const albumRelations = relations(album, ({ many }) => ({
  artists: many(albumArtist),
  ratings: many(albumRating),
  reviews: many(review),
}));

export const albumArtistRelations = relations(albumArtist, ({ one }) => ({
  album: one(album, { fields: [albumArtist.albumId], references: [album.id] }),
  artist: one(artist, { fields: [albumArtist.artistId], references: [artist.id] }),
}));

export const userRelations = relations(user, ({ many }) => ({
  albumRatings: many(albumRating),
  artistRatings: many(artistRating),
  reviews: many(review),
  following: many(follow, { relationName: "follower" }),
  followers: many(follow, { relationName: "following" }),
}));

export const albumRatingRelations = relations(albumRating, ({ one }) => ({
  user: one(user, { fields: [albumRating.userId], references: [user.id] }),
  album: one(album, { fields: [albumRating.albumId], references: [album.id] }),
}));

export const artistRatingRelations = relations(artistRating, ({ one }) => ({
  user: one(user, { fields: [artistRating.userId], references: [user.id] }),
  artist: one(artist, { fields: [artistRating.artistId], references: [artist.id] }),
}));

export const reviewRelations = relations(review, ({ one }) => ({
  user: one(user, { fields: [review.userId], references: [user.id] }),
  album: one(album, { fields: [review.albumId], references: [album.id] }),
}));

export const followRelations = relations(follow, ({ one }) => ({
  follower: one(user, {
    fields: [follow.followerId],
    references: [user.id],
    relationName: "follower",
  }),
  following: one(user, {
    fields: [follow.followingId],
    references: [user.id],
    relationName: "following",
  }),
}));
