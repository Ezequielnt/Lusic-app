import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getBox } from "@/lib/social/boxes";
import { getSession } from "@/lib/session";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { RelativeTime } from "@/components/social/relative-time";
import { UserLink } from "@/components/social/user-link";

export async function generateMetadata({ params }: PageProps<"/box/[id]">): Promise<Metadata> {
  const { id } = await params;
  const box = await getBox(id);
  if (!box) return { title: "Box" };
  return { title: `${box.title}, a box by ${box.author.name}`, description: box.description ?? undefined };
}

export default function BoxPage({ params }: PageProps<"/box/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-surface" />}>
        {params.then(({ id }) => (
          <BoxView id={id} />
        ))}
      </Suspense>
    </main>
  );
}

async function BoxView({ id }: { id: string }) {
  const [box, session] = await Promise.all([getBox(id), getSession()]);
  if (!box) notFound();
  const isOwner = session?.user.id === box.author.id;

  return (
    <>
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-muted">
          {box.ranked ? "Ranked box" : "Box"}
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{box.title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
          <span>
            by <UserLink user={box.author} className="font-medium text-foreground" />
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {box.albums.length} album{box.albums.length === 1 ? "" : "s"}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            updated <RelativeTime date={box.updatedAt} className="" />
          </span>
        </p>
        {box.description && (
          <p className="max-w-2xl whitespace-pre-line break-words leading-relaxed">{box.description}</p>
        )}
        {isOwner && (
          <Link
            href={`/box/${box.id}/edit`}
            className="inline-flex h-9 w-fit items-center rounded-lg border border-line-strong px-4 text-sm font-medium hover:bg-surface"
          >
            Edit box
          </Link>
        )}
      </header>

      {box.albums.length === 0 ? (
        <p className="rounded-xl border border-line p-6 text-center text-muted">This box is empty.</p>
      ) : (
        <ol className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-5">
          {box.albums.map((album) => (
            <li key={album.albumId} className="group flex min-w-0 flex-col gap-2">
              <Link href={`/album/${album.mbid}`} className="relative block">
                <Cover src={album.coverUrl} alt={`Cover of ${album.title}`} size={250} className="transition group-hover:opacity-90" />
                {box.ranked && (
                  <span className="absolute top-1.5 left-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-background/85 px-1.5 font-display text-xs font-bold tabular-nums shadow-sm backdrop-blur">
                    {album.position}
                  </span>
                )}
              </Link>
              <div className="min-w-0">
                <Link href={`/album/${album.mbid}`} className="line-clamp-2 text-sm font-medium leading-snug underline-offset-4 hover:underline">
                  {album.title}
                </Link>
                <ArtistCredit artists={album.artists} linked={false} className="line-clamp-1 text-xs text-muted" />
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
