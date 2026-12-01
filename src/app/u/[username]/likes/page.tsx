import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { getUserLikedAlbums, getUserLikedReviews, getUserLikedTracks, withReviewLikes } from "@/lib/social/likes";
import { getProfile } from "@/lib/social/profiles";
import { AlbumCard } from "@/components/music/album-card";
import { SongList } from "@/components/music/song-list";
import { ActivityList } from "@/components/social/activity-list";
import { ListSkeleton } from "@/components/social/list-skeleton";

export async function generateMetadata({ params }: PageProps<"/u/[username]/likes">): Promise<Metadata> {
  const { username } = await params;
  return { title: `Liked by @${username.toLowerCase()}` };
}

export default function UserLikesPage({ params }: PageProps<"/u/[username]/likes">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      {params.then(({ username }) => (
        <UserLikes username={username} />
      ))}
    </Suspense>
  );
}

async function UserLikes({ username }: { username: string }) {
  const profile = await getProfile(username);
  if (!profile) notFound();
  const [albums, tracks, likedReviews, session] = await Promise.all([
    getUserLikedAlbums(profile.id),
    getUserLikedTracks(profile.id),
    getUserLikedReviews(profile.id),
    getSession(),
  ]);
  const viewerId = session?.user.id ?? null;
  const reviews = await withReviewLikes(likedReviews, viewerId);
  const isSelf = viewerId === profile.id;

  if (albums.length === 0 && tracks.length === 0 && reviews.length === 0) {
    return (
      <p className="py-6 text-sm text-muted">
        {isSelf
          ? "Nothing liked yet. Tap the heart on an album, a song or a review to keep it here."
          : `${profile.name} hasn't liked anything yet.`}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {albums.length > 0 && (
        <Section title="Albums">
          <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5">
            {albums.map((album) => (
              <li key={album.mbid}>
                <AlbumCard album={album} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {tracks.length > 0 && (
        <Section title="Songs">
          <SongList songs={tracks} />
        </Section>
      )}

      {reviews.length > 0 && (
        <Section title="Reviews">
          <ActivityList items={reviews} signInHref={`/sign-in?next=/u/${profile.username}/likes`} />
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
