import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getRecentBoxes } from "@/lib/social/boxes";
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
        <RecentBoxes />
      </Suspense>
    </main>
  );
}

async function RecentBoxes() {
  await connection();
  const boxes = await getRecentBoxes(36);
  if (boxes.length === 0) {
    return <p className="rounded-xl border border-line p-6 text-center text-muted">No boxes yet. Make the first one!</p>;
  }
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Recently updated</h2>
      <BoxGrid boxes={boxes} />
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
