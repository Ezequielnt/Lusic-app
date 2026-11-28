import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { searchAlbums, searchArtists } from "@/lib/music/catalog";
import { AlbumCard } from "@/components/music/album-card";
import { ArtistAvatar } from "@/components/music/artist-avatar";
import { artistTypeLabel, countryName } from "@/components/music/labels";
import { SearchForm } from "@/components/search-form";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Search" };

type SearchType = "albums" | "artists";

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6">
      <Suspense fallback={<SearchForm />}>
        {searchParams.then((params) => {
          const { q, type } = parseParams(params);
          return (
            <>
              <SearchForm defaultValue={q} type={type} autoFocus={!q} />
              {q && <SearchTabs q={q} type={type} />}
              {q && (
                <Suspense key={`${type}:${q}`} fallback={<ResultsSkeleton type={type} />}>
                  {type === "artists" ? <ArtistResults q={q} /> : <AlbumResults q={q} />}
                </Suspense>
              )}
            </>
          );
        })}
      </Suspense>
    </main>
  );
}

function parseParams(params: Record<string, string | string[] | undefined>) {
  const raw = Array.isArray(params.q) ? params.q[0] : params.q;
  const q = (raw ?? "").trim().slice(0, 100);
  const type: SearchType = params.type === "artists" ? "artists" : "albums";
  return { q, type };
}

function SearchTabs({ q, type }: { q: string; type: SearchType }) {
  const tabs: { value: SearchType; label: string }[] = [
    { value: "albums", label: "Albums" },
    { value: "artists", label: "Artists" },
  ];
  return (
    <nav className="flex gap-1 border-b border-zinc-200 dark:border-zinc-800">
      {tabs.map((tab) => (
        <Link
          key={tab.value}
          href={`/search?type=${tab.value}&q=${encodeURIComponent(q)}`}
          aria-current={tab.value === type ? "page" : undefined}
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
            tab.value === type
              ? "border-foreground text-foreground"
              : "border-transparent text-zinc-500 hover:text-foreground"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

async function AlbumResults({ q }: { q: string }) {
  let albums;
  try {
    albums = await searchAlbums(q);
  } catch {
    return <SearchError />;
  }
  if (albums.length === 0) return <NoResults q={q} />;

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {albums.map((album) => (
        <li key={album.mbid}>
          <AlbumCard album={album} />
        </li>
      ))}
    </ul>
  );
}

async function ArtistResults({ q }: { q: string }) {
  let artists;
  try {
    artists = await searchArtists(q);
  } catch {
    return <SearchError />;
  }
  if (artists.length === 0) return <NoResults q={q} />;

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {artists.map((artist) => {
        const meta = [artistTypeLabel(artist.type), countryName(artist.country), artist.disambiguation]
          .filter(Boolean)
          .join(" · ");
        return (
          <li key={artist.mbid}>
            <Link
              href={`/artist/${artist.mbid}`}
              className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              <ArtistAvatar name={artist.name} className="size-12 text-sm" />
              <div className="min-w-0">
                <p className="truncate font-medium">{artist.name}</p>
                {meta && <p className="truncate text-sm text-zinc-500">{meta}</p>}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function NoResults({ q }: { q: string }) {
  return <p className="py-10 text-center text-zinc-500">No results for &ldquo;{q}&rdquo;.</p>;
}

function SearchError() {
  return <Alert>MusicBrainz is not responding right now. Please try again in a moment.</Alert>;
}

function ResultsSkeleton({ type }: { type: SearchType }) {
  if (type === "artists") {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading results">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="size-12 animate-pulse rounded-full bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-40 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div
      className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
      aria-busy="true"
      aria-label="Loading results"
    >
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <div className="aspect-square animate-pulse rounded-md bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
      ))}
    </div>
  );
}
