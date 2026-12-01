import "server-only";
import { getFollowingBoxes, type BoxSummary } from "./boxes";
import { withReviewLikes } from "./likes";
import { getFeed, type Activity, type PublicUser } from "./profiles";
import { getTrendingAlbums, getTrendingReviews, getTrendingTracks } from "./trends";

export type BoxActivity = { kind: "box"; at: Date; user: PublicUser; box: BoxSummary };
export type FeedItem = Activity | BoxActivity;

/** Boxes from friends this old or newer show up in the Friends timeline. */
const BOX_DAYS = 90;

/**
 * Everything the people `userId` follows did, newest first: reviews, ratings and
 * new boxes. No ranking, just a timeline.
 */
export async function getFriendsTimeline(userId: string, limit = 60): Promise<FeedItem[]> {
  const since = new Date(Date.now() - BOX_DAYS * 24 * 60 * 60 * 1000);
  const [activity, boxes] = await Promise.all([getFeed(userId, limit), getFollowingBoxes(userId, since, 20)]);
  const items: FeedItem[] = [
    ...activity,
    ...boxes.map((box) => ({ kind: "box" as const, at: box.createdAt, user: box.author, box })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, limit);
  return withReviewLikes(items, userId);
}

/** The community feed: trending albums and songs, and reviews ranked by the trends algorithm. */
export async function getCommunityFeed(viewerId: string | null) {
  const [albums, tracks, reviews] = await Promise.all([getTrendingAlbums(), getTrendingTracks(), getTrendingReviews()]);
  const others = reviews.filter((review) => review.user.id !== viewerId).slice(0, 25);
  return { albums, tracks, reviews: await withReviewLikes(others, viewerId) };
}
