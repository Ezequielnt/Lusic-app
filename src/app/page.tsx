import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { getPopularAlbums, getTopRatedAlbums } from "@/lib/music/discover";
import { getSession } from "@/lib/session";
import { withReviewLikes } from "@/lib/social/likes";
import { getFeed, getGlobalActivity } from "@/lib/social/profiles";
import { AlbumRow } from "@/components/music/album-row";
import { ActivityList } from "@/components/social/activity-list";
import { ListSkeleton } from "@/components/social/list-skeleton";
import { SearchForm } from "@/components/search-form";
import { LogoMark } from "@/components/logo";
import { BoxGrid } from "@/components/boxes/box-card";
import { getRecentBoxes } from "@/lib/social/boxes";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 py-8 sm:py-12">
      <section className="flex flex-col items-center gap-5 text-center">
        <div className="flex flex-col gap-2">
          <h1 className="flex justify-center">
            <LogoMark className="size-20 sm:size-24" />
            {/* The logo has no letters, so the page title stays readable to screen readers and search. */}
            <span className="sr-only">Lusic</span>
          </h1>
          <p className="max-w-md text-lg text-muted">Rate, review and discover albums and artists.</p>
        </div>
        <div className="w-full max-w-md">
          <SearchForm />
        </div>
      </section>

      <Suspense fallback={<RowSkeleton title="Popular this week" />}>
        <PopularThisWeek />
      </Suspense>

      <Suspense fallback={<RowSkeleton title="Top rated this week" />}>
        <TopRatedThisWeek />
      </Suspense>

      <Suspense fallback={null}>
        <RecentBoxes />
      </Suspense>

      <Suspense fallback={null}>
        <FriendsActivity />
      </Suspense>

      <Suspense
        fallback={
          <ListSection title="Recent reviews">
            <ListSkeleton />
          </ListSection>
        }
      >
        <RecentReviews />
      </Suspense>
    </main>
  );
}

// ---------- Sections ----------

/** Latest ratings and reviews from the people you follow (signed-in users only). */
async function FriendsActivity() {
  const session = await getSession();
  if (!session) return null;
  const items = await withReviewLikes(await getFeed(session.user.id, 5), session.user.id);

  return (
    <ListSection title="Recent friends activity" href="/friends" linkLabel="See all friends activity">
      {items.length > 0 ? (
        <ActivityList items={items} />
      ) : (
        <p className="rounded-xl border border-line p-4 text-sm text-muted">
          Nothing from your friends yet. Follow people from their profile to see what they rate and review here.
        </p>
      )}
    </ListSection>
  );
}

async function PopularThisWeek() {
  // Rendered per request; the rankings themselves are cached for a few minutes.
  await connection();
  const albums = await getPopularAlbums();
  if (albums.length === 0) return <EmptyCommunity />;

  return (
    <RowSection title="Popular this week" description="Most rated in the last 7 days">
      <AlbumRow albums={albums} />
    </RowSection>
  );
}

async function TopRatedThisWeek() {
  await connection();
  const albums = await getTopRatedAlbums();
  if (albums.length === 0) return null;

  return (
    <RowSection title="Top rated this week" description="Best average from the last 7 days, weighted by number of ratings">
      <AlbumRow albums={albums} />
    </RowSection>
  );
}

async function RecentBoxes() {
  await connection();
  const boxes = await getRecentBoxes(3);
  if (boxes.length === 0) return null;

  return (
    <ListSection title="New boxes" href="/boxes" linkLabel="See all boxes">
      <BoxGrid boxes={boxes} />
    </ListSection>
  );
}

async function RecentReviews() {
  const [activity, session] = await Promise.all([getGlobalActivity(40), getSession()]);
  const recent = activity.filter((item) => item.kind === "review" && item.body).slice(0, 6);
  if (recent.length === 0) return null;
  const reviews = await withReviewLikes(recent, session?.user.id ?? null);

  return (
    <ListSection title="Recent reviews">
      <ActivityList items={reviews} signInHref="/sign-in?next=/" />
    </ListSection>
  );
}

// ---------- Layout helpers ----------

function SectionHeader({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-medium text-accent underline-offset-4 hover:underline">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

function RowSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeader title={title} description={description} />
      {children}
    </section>
  );
}

function ListSection({
  title,
  href,
  linkLabel,
  children,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <SectionHeader title={title} href={href} linkLabel={linkLabel} />
      {children}
    </section>
  );
}

function EmptyCommunity() {
  return (
    <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong px-6 py-10 text-center">
      <h2 className="text-xl font-bold tracking-tight">Nothing rated yet</h2>
      <p className="max-w-sm text-sm text-muted">
        Search for an album you love and give it a rating. Popular and top-rated albums will show up here.
      </p>
      <Link
        href="/search"
        className="mt-1 inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:opacity-90"
      >
        Find an album
      </Link>
    </section>
  );
}

function RowSkeleton({ title }: { title: string }) {
  return (
    <section className="flex flex-col gap-4" aria-busy="true" aria-label={`Loading ${title}`}>
      <SectionHeader title={title} />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="w-36 shrink-0 sm:w-40 lg:w-44">
            <div className="aspect-square animate-pulse rounded-md bg-surface-strong" />
            <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-surface-strong" />
          </div>
        ))}
      </div>
    </section>
  );
}
