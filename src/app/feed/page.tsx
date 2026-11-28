import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { countFollowing, getFeed, getGlobalActivity } from "@/lib/social/profiles";
import { getSession } from "@/lib/session";
import { ActivityList } from "@/components/social/activity-list";
import { ListSkeleton } from "@/components/social/list-skeleton";

export const metadata: Metadata = { title: "Feed" };

export default function FeedPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Feed</h1>
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <Feed />
      </Suspense>
    </main>
  );
}

async function Feed() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/feed");

  const feed = await getFeed(session.user.id);
  if (feed.length > 0) return <ActivityList items={feed} />;

  // Nothing from people you follow yet: show what's happening on Lusic.
  const [following, everyone] = await Promise.all([countFollowing(session.user.id), getGlobalActivity()]);
  const others = everyone.filter((item) => item.user.id !== session.user.id);

  return (
    <div className="flex flex-col gap-6">
      <p className="rounded-xl border border-zinc-200 p-4 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        {following === 0
          ? "You're not following anyone yet. Follow people to see their ratings and reviews here."
          : "The people you follow haven't rated anything yet."}{" "}
        Find albums with{" "}
        <Link href="/search" className="font-medium text-foreground underline underline-offset-4">
          search
        </Link>
        .
      </p>
      {others.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Recent activity on Lusic</h2>
          <ActivityList items={others} />
        </section>
      )}
    </div>
  );
}
