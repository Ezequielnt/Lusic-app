import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { getPopularBoxes, getUserBoxes, getUserLikedBoxes, type BoxSummary } from "@/lib/social/boxes";
import { BoxGrid } from "@/components/boxes/box-card";

export const metadata: Metadata = {
  title: "Boxes",
  description: "Lists of albums put together by the Lusic community.",
};

export default function BoxesPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold tracking-tight">
            Boxes<span className="text-accent">.</span>
          </h1>
          <p className="max-w-xl text-muted">
            Crates of albums put together by the community: top tens, deep cuts, albums for a mood or a moment.
          </p>
        </div>
        <Link
          href="/boxes/new"
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-accent px-5 text-sm font-medium text-on-accent hover:opacity-90"
        >
          New box
        </Link>
      </header>
      <Suspense fallback={<BoxGridSkeleton />}>
        <PopularBoxes />
      </Suspense>
      <Suspense fallback={null}>
        <LikedBoxes />
      </Suspense>
      <Suspense fallback={null}>
        <MyBoxes />
      </Suspense>
    </main>
  );
}

const PREVIEW = 6;

async function PopularBoxes() {
  await connection();
  const boxes = await getPopularBoxes(24);
  if (boxes.length === 0) {
    return (
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Popular</h2>
        <p className="rounded-xl border border-line p-6 text-center text-muted">
          No popular boxes yet. Like the boxes you enjoy, or make the first one!
        </p>
      </section>
    );
  }
  return <BoxSection title="Popular" description="The boxes the community is liking lately" boxes={boxes} />;
}

/** The viewer's liked boxes; nothing for signed-out visitors or before their first like. */
async function LikedBoxes() {
  const session = await getSession();
  if (!session) return null;
  const boxes = await getUserLikedBoxes(session.user.id, PREVIEW + 1);
  if (boxes.length === 0) return null;
  const username = session.user.username;
  return (
    <BoxSection
      title="Liked"
      description="Boxes you gave a heart"
      boxes={boxes.slice(0, PREVIEW)}
      more={boxes.length > PREVIEW && username ? { href: `/u/${username}/likes`, label: "See all your likes" } : undefined}
    />
  );
}

/** The viewer's own boxes, the most liked first. Nothing for signed-out visitors. */
async function MyBoxes() {
  const session = await getSession();
  if (!session) return null;
  const boxes = await getUserBoxes(session.user.id, "likes");
  if (boxes.length === 0) {
    return (
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">My boxes</h2>
        <p className="text-sm text-muted">
          You haven&apos;t made any boxes yet.{" "}
          <Link href="/boxes/new" className="font-medium text-accent underline-offset-4 hover:underline">
            Make your first one
          </Link>
        </p>
      </section>
    );
  }
  return <BoxSection title="My boxes" boxes={boxes} showAuthor={false} />;
}

function BoxSection({
  title,
  description,
  boxes,
  more,
  showAuthor,
}: {
  title: string;
  description?: string;
  boxes: BoxSummary[];
  more?: { href: string; label: string };
  showAuthor?: boolean;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
          {description && <p className="text-sm text-muted">{description}</p>}
        </div>
        {more && (
          <Link href={more.href} className="shrink-0 text-sm font-medium text-accent underline-offset-4 hover:underline">
            {more.label}
          </Link>
        )}
      </div>
      <BoxGrid boxes={boxes} showAuthor={showAuthor} />
    </section>
  );
}


function BoxGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3" aria-busy="true" aria-label="Loading boxes">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <div className="aspect-[2.1/1] animate-pulse rounded-lg bg-surface" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-surface" />
        </div>
      ))}
    </div>
  );
}
