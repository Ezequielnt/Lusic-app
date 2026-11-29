"use client";

import { useState, useTransition, type FormEvent } from "react";
import { moveAlbumInBox, searchAlbumsForBox, setAlbumInBox } from "@/lib/actions/boxes";
import type { AlbumSummary } from "@/lib/music/catalog";
import type { BoxAlbum } from "@/lib/social/boxes";
import { BOX_LIMITS } from "@/lib/social/limits";
import { Cover } from "@/components/music/cover";
import { Alert } from "@/components/ui/alert";

const iconButton =
  "flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent";

const credit = (artists: { name: string; joinPhrase: string }[]) =>
  artists.map((artist) => artist.name + artist.joinPhrase).join("");

/** Search to add albums, plus the box's albums with reorder and remove buttons. */
export function BoxAlbumEditor({ boxId, albums }: { boxId: string; albums: BoxAlbum[] }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AlbumSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searching, startSearch] = useTransition();
  const [pending, startTransition] = useTransition();
  const inBox = new Set(albums.map((a) => a.mbid));

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    startSearch(async () => setResults(await searchAlbumsForBox(q)));
  }

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Something went wrong.");
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Add albums</h2>
        <form onSubmit={search} role="search" className="flex gap-2">
          <label htmlFor="box-search" className="sr-only">
            Search albums
          </label>
          <input
            id="box-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search albums…"
            minLength={2}
            maxLength={100}
            className="h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-transparent px-3 text-base outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
          />
          <button
            type="submit"
            disabled={searching}
            className="h-11 shrink-0 rounded-lg border border-line-strong px-4 text-sm font-medium hover:bg-surface disabled:opacity-50"
          >
            {searching ? "Searching…" : "Search"}
          </button>
        </form>
        {results && (
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
            {results.length === 0 && <li className="p-3 text-sm text-muted">No albums found.</li>}
            {results.map((result) => {
              const added = inBox.has(result.mbid);
              return (
                <li key={result.mbid} className="flex items-center gap-3 p-2">
                  <Cover src={result.coverUrl} alt="" size={250} className="w-11 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{result.title}</p>
                    <p className="truncate text-xs text-muted">
                      {credit(result.artists)}
                      {result.year && ` · ${result.year}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={pending || (!added && albums.length >= BOX_LIMITS.albums)}
                    onClick={() => run(() => setAlbumInBox(boxId, result.mbid, !added))}
                    className={`h-8 shrink-0 rounded-lg px-3 text-xs font-medium disabled:opacity-50 ${
                      added ? "border border-line-strong text-muted hover:bg-surface" : "bg-accent text-on-accent hover:opacity-90"
                    }`}
                  >
                    {added ? "Added ✓" : "Add"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {error && <Alert>{error}</Alert>}

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold">
          In this box <span className="font-normal text-muted">({albums.length}/{BOX_LIMITS.albums})</span>
        </h2>
        {albums.length === 0 ? (
          <p className="text-sm text-muted">
            Empty for now. Search above, or use &quot;Add to a box&quot; on any album page.
          </p>
        ) : (
          <ol className="flex flex-col divide-y divide-line">
            {albums.map((album, i) => (
              <li key={album.albumId} className="flex items-center gap-3 py-2">
                <span className="w-6 text-right text-sm text-muted tabular-nums">{i + 1}</span>
                <Cover src={album.coverUrl} alt="" size={250} className="w-11 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{album.title}</p>
                  <p className="truncate text-xs text-muted">{credit(album.artists)}</p>
                </div>
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    className={iconButton}
                    disabled={pending || i === 0}
                    onClick={() => run(() => moveAlbumInBox(boxId, album.albumId, -1))}
                    aria-label={`Move ${album.title} up`}
                  >
                    <Chevron up />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={pending || i === albums.length - 1}
                    onClick={() => run(() => moveAlbumInBox(boxId, album.albumId, 1))}
                    aria-label={`Move ${album.title} down`}
                  >
                    <Chevron />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={pending}
                    onClick={() => run(() => setAlbumInBox(boxId, album.mbid, false))}
                    aria-label={`Remove ${album.title}`}
                  >
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={up ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
