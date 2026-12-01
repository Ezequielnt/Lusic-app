import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { getSession } from "@/lib/session";
import { getCommunityFeed } from "@/lib/social/feed";
import { getLikedTrackIdsAmong } from "@/lib/social/likes";
import { AlbumRow } from "@/components/music/album-row";
import { SongList } from "@/components/music/song-list";
import { ActivityList } from "@/components/social/activity-list";
import { ListSkeleton } from "@/components/social/list-skeleton";

export const metadata: Metadata = { title: "Feed" };

export default function FeedPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Feed</h1>
        <p className="text-sm text-muted">What the Lusic community is into right now.</p>
      </div>
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <Feed />
      </Suspense>
    </main>
  );
}

async function Feed() {
  const session = await getSession();
  const viewerId = session?.user.id ?? null;
  const { albums, tracks, reviews } = await getCommunityFeed(viewerId);
  const likedIds = await getLikedTrackIdsAmong(
    tracks.map((track) => track.id),
    viewerId,
  );

  if (albums.length === 0 && tracks.length === 0 && reviews.length === 0) {
    return <p className="rounded-xl border border-line p-4 text-sm text-muted">Nothing trending yet. Rate and review some albums to get things going.</p>;
  }

  return (
    <div className="flex flex-col gap-10">
      {albums.length > 0 && (
        <FeedSection title="Trending albums" description="Most liked, reviewed and rated this week">
          <AlbumRow albums={albums} />
        </FeedSection>
      )}
      {tracks.length > 0 && (
        <FeedSection title="Trending songs" description="The songs people are loving this week">
          <SongList
            songs={tracks}
            numbered
            likes={{ likedIds, signedIn: viewerId !== null, signInHref: "/sign-in?next=/feed" }}
          />
        </FeedSection>
      )}
      {reviews.length > 0 && (
        <FeedSection title="Top reviews" description="Rising reviews from the community">
          <ActivityList items={reviews} signInHref="/sign-in?next=/feed" />
        </FeedSection>
      )}
    </div>
  );
}

function FeedSection({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}
