import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { coverArtUrl, getAlbum, isMbid } from "@/lib/music/catalog";
import { ArtistCredit } from "@/components/music/artist-credit";
import { Cover } from "@/components/music/cover";
import { albumTypeLabel } from "@/components/music/labels";

export async function generateMetadata({ params }: PageProps<"/album/[mbid]">): Promise<Metadata> {
  const { mbid } = await params;
  const album = isMbid(mbid) ? await getAlbum(mbid).catch(() => null) : null;
  if (!album) return { title: "Album" };
  const artists = album.artists.map((a) => a.name + a.joinPhrase).join("");
  return { title: `${album.title} by ${artists}` };
}

export default function AlbumPage({ params }: PageProps<"/album/[mbid]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <Suspense fallback={<AlbumSkeleton />}>
        {params.then(({ mbid }) => (
          <AlbumView mbid={mbid} />
        ))}
      </Suspense>
    </main>
  );
}

async function AlbumView({ mbid }: { mbid: string }) {
  if (!isMbid(mbid)) notFound();
  const album = await getAlbum(mbid);
  if (!album) notFound();

  const meta = [albumTypeLabel(album.type, album.secondaryTypes), album.firstReleaseDate]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-10">
      <Cover
        src={coverArtUrl(album.mbid, 500)}
        alt={`Cover of ${album.title}`}
        size={500}
        priority
        className="mx-auto w-full max-w-xs shadow-sm sm:mx-0 sm:w-64 sm:shrink-0 md:w-72"
      />
      <div className="flex min-w-0 flex-col gap-3 text-center sm:text-left">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{album.title}</h1>
        <ArtistCredit artists={album.artists} className="text-lg text-zinc-700 dark:text-zinc-300" />
        {meta && <p className="text-sm text-zinc-500">{meta}</p>}
        <p className="mt-4 text-xs text-zinc-500">
          Data from{" "}
          <a
            href={`https://musicbrainz.org/release-group/${album.mbid}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            MusicBrainz
          </a>
          . Cover from the Cover Art Archive.
        </p>
      </div>
    </article>
  );
}

function AlbumSkeleton() {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:gap-10" aria-busy="true" aria-label="Loading album">
      <div className="mx-auto aspect-square w-full max-w-xs animate-pulse rounded-md bg-zinc-200 sm:mx-0 sm:w-64 md:w-72 dark:bg-zinc-800" />
      <div className="flex flex-1 flex-col items-center gap-3 sm:items-start">
        <div className="h-9 w-2/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-6 w-1/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
}
