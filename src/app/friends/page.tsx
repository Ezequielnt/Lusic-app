import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { getFriendsTimeline } from "@/lib/social/feed";
import { countFollowing } from "@/lib/social/profiles";
import { ActivityList } from "@/components/social/activity-list";
import { ListSkeleton } from "@/components/social/list-skeleton";

export const metadata: Metadata = { title: "Friends" };

export default function FriendsPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Friends</h1>
        <p className="text-sm text-muted">Everything the people you follow rate, review and put in boxes.</p>
      </div>
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <Timeline />
      </Suspense>
    </main>
  );
}

async function Timeline() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/friends");

  const [items, following] = await Promise.all([
    getFriendsTimeline(session.user.id),
    countFollowing(session.user.id),
  ]);
  if (items.length > 0) return <ActivityList items={items} />;

  return (
    <p className="rounded-xl border border-line p-4 text-sm text-muted">
      {following === 0 ? (
        <>
          You&apos;re not following anyone yet.{" "}
          <Link href="/search?type=people" className="font-medium text-foreground underline underline-offset-4">
            Find people
          </Link>{" "}
          to see what they&apos;re up to here.
        </>
      ) : (
        "The people you follow haven't done anything yet."
      )}{" "}
      Meanwhile, see what&apos;s trending in the{" "}
      <Link href="/feed" className="font-medium text-foreground underline underline-offset-4">
        feed
      </Link>
      .
    </p>
  );
}
