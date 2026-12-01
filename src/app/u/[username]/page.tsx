import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { withReviewLikes } from "@/lib/social/likes";
import { getProfile, getUserActivity } from "@/lib/social/profiles";
import { ActivityList } from "@/components/social/activity-list";
import { ListSkeleton } from "@/components/social/list-skeleton";

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(username);
  return { title: profile ? `${profile.name} (@${profile.username})` : "Profile" };
}

export default function ProfilePage({ params }: PageProps<"/u/[username]">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      {params.then(({ username }) => (
        <ProfileActivity username={username} />
      ))}
    </Suspense>
  );
}

async function ProfileActivity({ username }: { username: string }) {
  const profile = await getProfile(username);
  if (!profile) notFound();
  const [activity, session] = await Promise.all([getUserActivity(profile.id), getSession()]);
  const items = await withReviewLikes(activity, session?.user.id ?? null);
  return (
    <ActivityList
      items={items}
      showUser={false}
      empty={`${profile.name} hasn't rated anything yet.`}
      signInHref={`/sign-in?next=/u/${username}`}
    />
  );
}
