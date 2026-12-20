import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { searchAlbums, searchArtists } from "@/lib/music/catalog";
import { searchBoxes } from "@/lib/social/boxes";
import { searchUsers } from "@/lib/social/profiles";
import { getSession } from "@/lib/session";
import { BoxCard } from "@/components/boxes/box-card";
import { AlbumCard } from "@/components/music/album-card";
import { ArtistImage } from "@/components/music/artist-image";
import { FollowButton } from "@/components/social/follow-button";
import { UserList } from "@/components/social/user-list";
import { SearchForm } from "@/components/search-form";
import { ShowMore } from "@/components/show-more";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Search" };

type SearchType = "artists" | "albums" | "boxes" | "people";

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
                  {type === "artists" ? (
                    <ArtistResults q={q} />
                  ) : type === "albums" ? (
                    <AlbumResults q={q} />
                  ) : type === "boxes" ? (
                    <BoxResults q={q} />
                  ) : (
                    <PeopleResults q={q} />
                  )}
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
  const type: SearchType =
    params.type === "albums" || params.type === "boxes" || params.type === "people" ? params.type : "artists";
  return { q, type };
}

function SearchTabs({ q, type }: { q: string; type: SearchType }) {
  const tabs: { value: SearchType; label: string }[] = [
    { value: "artists", label: "Artists" },
    { value: "albums", label: "Albums" },
    { value: "boxes", label: "Boxes" },
    { value: "people", label: "People" },
  ];
  return (
    <nav className="flex gap-1 border-b border-line">
      {tabs.map((tab) => (
        <Link
          key={tab.value}
          href={`/search?type=${tab.value}&q=${encodeURIComponent(q)}`}
          aria-current={tab.value === type ? "page" : undefined}
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
            tab.value === type
              ? "border-accent text-foreground"
              : "border-transparent text-muted hover:text-foreground"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

async function BoxResults({ q }: { q: string }) {
  let boxes;
  try {
    boxes = await searchBoxes(q);
  } catch {
    return <SearchError />;
  }
  if (boxes.length === 0) return <NoResults q={q} />;

  return (
    <ShowMore
      className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3"
      items={boxes.map((box) => (
        <li key={box.id}>
          <BoxCard box={box} />
        </li>
      ))}
    />
  );
}

async function PeopleResults({ q }: { q: string }) {
  const session = await getSession();
  const viewerId = session?.user.id;
  let people;
  try {
    people = await searchUsers(q, viewerId);
  } catch {
    return <Alert>Search is not available right now. Please try again in a moment.</Alert>;
  }
  if (people.length === 0) return <NoResults q={q} />;

  return (
    <UserList
      users={people}
      empty=""
      action={
        viewerId
          ? (person) => <FollowButton userId={person.id} initialFollowing={person.viewerFollows} />
          : undefined
      }
    />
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
    <ShowMore
      className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
      items={albums.map((album) => (
        <li key={album.mbid}>
          <AlbumCard album={album} />
        </li>
      ))}
    />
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
    <ShowMore
      className="divide-y divide-line"
      items={artists.map((artist) => {
        const meta = artist.disambiguation;
        return (
          <li key={artist.mbid}>
            <Link
              href={`/artist/${artist.mbid}`}
              className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-surface"
            >
              <ArtistImage name={artist.name} releaseMbids={artist.imageMbids} size={250} className="size-12 text-sm" />
              <div className="min-w-0">
                <p className="truncate font-medium">{artist.name}</p>
                {meta && <p className="truncate text-sm text-muted">{meta}</p>}
              </div>
            </Link>
          </li>
        );
      })}
    />
  );
}

function NoResults({ q }: { q: string }) {
  return <p className="py-10 text-center text-muted">No results for &ldquo;{q}&rdquo;.</p>;
}

function SearchError() {
  return <Alert>MusicBrainz is not responding right now. Please try again in a moment.</Alert>;
}

function ResultsSkeleton({ type }: { type: SearchType }) {
  if (type === "artists" || type === "people") {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading results">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="size-12 animate-pulse rounded-full bg-surface-strong" />
            <div className="h-4 w-40 animate-pulse rounded bg-surface-strong" />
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
          <div className="aspect-square animate-pulse rounded-md bg-surface-strong" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-surface-strong" />
        </div>
      ))}
    </div>
  );
}
