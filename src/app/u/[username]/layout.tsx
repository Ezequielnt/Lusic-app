import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProfile, isFollowing } from "@/lib/social/profiles";
import { getSession } from "@/lib/session";
import { UserAvatar } from "@/components/social/user-avatar";
import { FollowButton } from "@/components/social/follow-button";
import { ProfileTabs } from "@/components/social/profile-tabs";
import { Big3Shelf } from "@/components/big3/big3-shelf";
import { getBig3 } from "@/lib/social/favorites";

const joinedFormat = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });

export default function ProfileLayout({ children, params }: LayoutProps<"/u/[username]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:py-10">
      {/* Don't await params at the top of a layout: resolve them behind a boundary. */}
      <Suspense fallback={<HeaderSkeleton />}>
        {params.then(({ username }) => (
          <ProfileHeader username={username} />
        ))}
      </Suspense>
      {children}
    </main>
  );
}

async function ProfileHeader({ username }: { username: string }) {
  const profile = await getProfile(username);
  if (!profile || !profile.username) notFound();

  const session = await getSession();
  const viewerId = session?.user.id;
  const isSelf = viewerId === profile.id;
  const [followsThem, big3] = await Promise.all([
    viewerId && !isSelf ? isFollowing(viewerId, profile.id) : false,
    getBig3(profile.id),
  ]);

  const stats = [
    { label: "Ratings", value: profile.counts.ratings },
    { label: "Reviews", value: profile.counts.reviews },
    { label: "Followers", value: profile.counts.followers, href: `/u/${profile.username}/followers` },
    { label: "Following", value: profile.counts.following, href: `/u/${profile.username}/following` },
  ];

  return (
    <header className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
        <UserAvatar name={profile.name} image={profile.image} px={96} className="size-20 text-xl sm:size-24 sm:text-2xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{profile.name}</h1>
            <p className="text-muted">@{profile.username}</p>
          </div>
          {profile.bio && (
            <p className="whitespace-pre-line break-words text-sm leading-relaxed">{profile.bio}</p>
          )}
          <p className="text-xs text-muted">Joined {joinedFormat.format(profile.createdAt)}</p>
        </div>
        <div className="shrink-0">
          {isSelf ? (
            <Link
              href="/settings/profile"
              className="inline-flex h-9 items-center rounded-lg border border-line-strong px-4 text-sm font-medium hover:bg-surface"
            >
              Edit profile
            </Link>
          ) : viewerId ? (
            <FollowButton userId={profile.id} initialFollowing={followsThem} />
          ) : (
            <Link
              href={`/sign-in?next=${encodeURIComponent(`/u/${profile.username}`)}`}
              className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:opacity-90"
            >
              Follow
            </Link>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-4 gap-2 text-center">
        {stats.map((stat) => {
          const content = (
            <>
              <dd className="text-lg font-semibold tabular-nums">{stat.value}</dd>
              <dt className="text-xs text-muted">{stat.label}</dt>
            </>
          );
          return stat.href ? (
            <Link key={stat.label} href={stat.href} className="flex flex-col-reverse rounded-lg py-1 hover:bg-surface">
              {content}
            </Link>
          ) : (
            <div key={stat.label} className="flex flex-col-reverse py-1">
              {content}
            </div>
          );
        })}
      </dl>

      <Big3Shelf albums={big3} isSelf={isSelf} name={profile.name} />

      <ProfileTabs username={profile.username} />
    </header>
  );
}

function HeaderSkeleton() {
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row" aria-busy="true" aria-label="Loading profile">
      <div className="size-20 animate-pulse rounded-full bg-surface-strong sm:size-24" />
      <div className="flex flex-col gap-2">
        <div className="h-7 w-40 animate-pulse rounded bg-surface-strong" />
        <div className="h-4 w-24 animate-pulse rounded bg-surface-strong" />
      </div>
    </div>
  );
}
