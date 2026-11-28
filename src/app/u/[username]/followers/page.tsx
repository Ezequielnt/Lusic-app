import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getFollowers, getProfile } from "@/lib/social/profiles";
import { ListSkeleton } from "@/components/social/list-skeleton";
import { UserList } from "@/components/social/user-list";

export async function generateMetadata({ params }: PageProps<"/u/[username]/followers">): Promise<Metadata> {
  const { username } = await params;
  return { title: `People following @${username.toLowerCase()}` };
}

export default function FollowersPage({ params }: PageProps<"/u/[username]/followers">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      {params.then(({ username }) => (
        <Followers username={username} />
      ))}
    </Suspense>
  );
}

async function Followers({ username }: { username: string }) {
  const profile = await getProfile(username);
  if (!profile) notFound();
  const users = await getFollowers(profile.id);
  return <UserList users={users} empty={`No one follows ${profile.name} yet.`} />;
}
