import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getFollowing, getProfile } from "@/lib/social/profiles";
import { ListSkeleton } from "@/components/social/list-skeleton";
import { UserList } from "@/components/social/user-list";

export async function generateMetadata({ params }: PageProps<"/u/[username]/following">): Promise<Metadata> {
  const { username } = await params;
  return { title: `People @${username.toLowerCase()} follows` };
}

export default function FollowingPage({ params }: PageProps<"/u/[username]/following">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      {params.then(({ username }) => (
        <Following username={username} />
      ))}
    </Suspense>
  );
}

async function Following({ username }: { username: string }) {
  const profile = await getProfile(username);
  if (!profile) notFound();
  const users = await getFollowing(profile.id);
  return <UserList users={users} empty={`${profile.name} isn't following anyone yet.`} />;
}
