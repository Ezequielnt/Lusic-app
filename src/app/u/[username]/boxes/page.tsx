import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getUserBoxes } from "@/lib/social/boxes";
import { getProfile } from "@/lib/social/profiles";
import { getSession } from "@/lib/session";
import { BoxCard } from "@/components/boxes/box-card";
import { ListSkeleton } from "@/components/social/list-skeleton";

export async function generateMetadata({ params }: PageProps<"/u/[username]/boxes">): Promise<Metadata> {
  const { username } = await params;
  return { title: `Boxes by @${username.toLowerCase()}` };
}

export default function UserBoxesPage({ params }: PageProps<"/u/[username]/boxes">) {
  return (
    <Suspense fallback={<ListSkeleton />}>
      {params.then(({ username }) => (
        <UserBoxes username={username} />
      ))}
    </Suspense>
  );
}

async function UserBoxes({ username }: { username: string }) {
  const profile = await getProfile(username);
  if (!profile) notFound();
  const [boxes, session] = await Promise.all([getUserBoxes(profile.id), getSession()]);
  const isSelf = session?.user.id === profile.id;

  return (
    <div className="flex flex-col gap-4">
      {isSelf && (
        <Link
          href="/boxes/new"
          className="inline-flex h-10 w-fit items-center rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:opacity-90"
        >
          New box
        </Link>
      )}
      {boxes.length === 0 ? (
        <p className="py-6 text-sm text-muted">
          {isSelf ? "You haven't made any boxes yet." : `${profile.name} hasn't made any boxes yet.`}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
          {boxes.map((box) => (
            <li key={box.id}>
              <BoxCard box={box} showAuthor={false} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
