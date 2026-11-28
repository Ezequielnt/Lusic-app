import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getArtist, isMbid, type ArtistDetail } from "@/lib/music/catalog";
import { AlbumCard } from "@/components/music/album-card";
import { ArtistAvatar } from "@/components/music/artist-avatar";
import { artistTypeLabel, countryName } from "@/components/music/labels";

export async function generateMetadata({ params }: PageProps<"/artist/[mbid]">): Promise<Metadata> {
  const { mbid } = await params;
  const artist = isMbid(mbid) ? await getArtist(mbid).catch(() => null) : null;
  return { title: artist?.name ?? "Artist" };
}

export default function ArtistPage({ params }: PageProps<"/artist/[mbid]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <Suspense fallback={<ArtistSkeleton />}>
        {params.then(({ mbid }) => (
          <ArtistView mbid={mbid} />
        ))}
      </Suspense>
    </main>
  );
}

async function ArtistView({ mbid }: { mbid: string }) {
  if (!isMbid(mbid)) notFound();
  const artist = await getArtist(mbid);
  if (!artist) notFound();

  const meta = [artistTypeLabel(artist.type), countryName(artist.country)].filter(Boolean).join(" · ");
  const sections = groupDiscography(artist.albums);

  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        <ArtistAvatar name={artist.name} className="size-24 text-2xl sm:size-28" />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{artist.name}</h1>
          {meta && <p className="text-sm text-zinc-500">{meta}</p>}
          {artist.disambiguation && <p className="text-sm text-zinc-500">{artist.disambiguation}</p>}
        </div>
      </header>

      {sections.length === 0 && <p className="text-zinc-500">No albums or EPs found for this artist.</p>}

      {sections.map((section) => (
        <section key={section.title} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">
            {section.title} <span className="font-normal text-zinc-500">({section.albums.length})</span>
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {section.albums.map((album) => (
              <li key={album.mbid}>
                <AlbumCard album={album} showArtist={false} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="text-xs text-zinc-500">
        Data from{" "}
        <a
          href={`https://musicbrainz.org/artist/${artist.mbid}`}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          MusicBrainz
        </a>
        .
      </p>
    </article>
  );
}

/** Studio albums first, then EPs, then everything else (live, compilations…). */
function groupDiscography(albums: ArtistDetail["albums"]) {
  const studio = albums.filter((a) => a.type === "album" && a.secondaryTypes.length === 0);
  const eps = albums.filter((a) => a.type === "ep" && a.secondaryTypes.length === 0);
  const other = albums.filter((a) => a.secondaryTypes.length > 0 || (a.type !== "album" && a.type !== "ep"));

  return [
    { title: "Albums", albums: studio },
    { title: "EPs", albums: eps },
    { title: "Live, compilations & more", albums: other },
  ].filter((section) => section.albums.length > 0);
}

function ArtistSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy="true" aria-label="Loading artist">
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="size-24 animate-pulse rounded-full bg-zinc-200 sm:size-28 dark:bg-zinc-800" />
        <div className="h-9 w-48 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-800" />
        ))}
      </div>
    </div>
  );
}
