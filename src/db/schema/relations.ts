import { relations } from "drizzle-orm";
import { user } from "./auth";
import { album, albumArtist, artist, track } from "./music";
import { albumLike, albumRating, artistRating, box, boxAlbum, boxComment, boxLike, favoriteAlbum, follow, review, reviewLike, trackLike, trackRating } from "./social";

export const artistRelations = relations(artist, ({ many }) => ({
  albums: many(albumArtist),
  ratings: many(artistRating),
}));

export const albumRelations = relations(album, ({ many }) => ({
  artists: many(albumArtist),
  ratings: many(albumRating),
  reviews: many(review),
  tracks: many(track),
}));

export const trackRelations = relations(track, ({ one, many }) => ({
  album: one(album, { fields: [track.albumId], references: [album.id] }),
  ratings: many(trackRating),
}));

export const trackRatingRelations = relations(trackRating, ({ one }) => ({
  user: one(user, { fields: [trackRating.userId], references: [user.id] }),
  track: one(track, { fields: [trackRating.trackId], references: [track.id] }),
}));

export const albumArtistRelations = relations(albumArtist, ({ one }) => ({
  album: one(album, { fields: [albumArtist.albumId], references: [album.id] }),
  artist: one(artist, { fields: [albumArtist.artistId], references: [artist.id] }),
}));

export const userRelations = relations(user, ({ many }) => ({
  albumRatings: many(albumRating),
  artistRatings: many(artistRating),
  reviews: many(review),
  trackRatings: many(trackRating),
  favoriteAlbums: many(favoriteAlbum),
  boxes: many(box),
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

export const reviewRelations = relations(review, ({ one, many }) => ({
  user: one(user, { fields: [review.userId], references: [user.id] }),
  album: one(album, { fields: [review.albumId], references: [album.id] }),
  likes: many(reviewLike),
}));

export const reviewLikeRelations = relations(reviewLike, ({ one }) => ({
  user: one(user, { fields: [reviewLike.userId], references: [user.id] }),
  review: one(review, { fields: [reviewLike.reviewId], references: [review.id] }),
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

export const favoriteAlbumRelations = relations(favoriteAlbum, ({ one }) => ({
  user: one(user, { fields: [favoriteAlbum.userId], references: [user.id] }),
  album: one(album, { fields: [favoriteAlbum.albumId], references: [album.id] }),
}));

export const boxRelations = relations(box, ({ one, many }) => ({
  user: one(user, { fields: [box.userId], references: [user.id] }),
  albums: many(boxAlbum),
}));

export const boxAlbumRelations = relations(boxAlbum, ({ one }) => ({
  box: one(box, { fields: [boxAlbum.boxId], references: [box.id] }),
  album: one(album, { fields: [boxAlbum.albumId], references: [album.id] }),
}));

export const albumLikeRelations = relations(albumLike, ({ one }) => ({
  user: one(user, { fields: [albumLike.userId], references: [user.id] }),
  album: one(album, { fields: [albumLike.albumId], references: [album.id] }),
}));

export const trackLikeRelations = relations(trackLike, ({ one }) => ({
  user: one(user, { fields: [trackLike.userId], references: [user.id] }),
  track: one(track, { fields: [trackLike.trackId], references: [track.id] }),
}));

export const boxLikeRelations = relations(boxLike, ({ one }) => ({
  user: one(user, { fields: [boxLike.userId], references: [user.id] }),
  box: one(box, { fields: [boxLike.boxId], references: [box.id] }),
}));

export const boxCommentRelations = relations(boxComment, ({ one }) => ({
  user: one(user, { fields: [boxComment.userId], references: [user.id] }),
  box: one(box, { fields: [boxComment.boxId], references: [box.id] }),
}));
