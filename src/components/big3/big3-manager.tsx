"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { moveInBig3, removeFromBig3 } from "@/lib/actions/favorites";
import type { FavoriteAlbum } from "@/lib/social/favorites";
import { Cover } from "@/components/music/cover";
import { Alert } from "@/components/ui/alert";

const iconButton =
  "flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent";

/** Settings section to reorder or remove albums from the Big 3. */
export function Big3Manager({ albums }: { albums: FavoriteAlbum[] }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Something went wrong.");
    });
  }

  return (
    <section id="big3" className="flex scroll-mt-20 flex-col gap-3 border-t border-line pt-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Your Big 3</h2>
        <p className="text-sm text-muted">
          Your three favorite albums, shown at the top of your profile. Add them with &quot;Add to your Big 3&quot;
          on any album page.
        </p>
      </div>

      {albums.length === 0 ? (
        <Link href="/search" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
          Find an album to add
        </Link>
      ) : (
        <ol className="flex flex-col divide-y divide-line">
          {albums.map((album, i) => (
            <li key={album.albumId} className="flex items-center gap-3 py-2">
              <span className="w-4 text-center font-display font-bold text-muted tabular-nums">{i + 1}</span>
              <Cover src={album.coverUrl} alt="" size={250} className="w-12 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{album.title}</p>
                <p className="truncate text-xs text-muted">
                  {album.artists.map((artist) => artist.name + artist.joinPhrase).join("")}
                </p>
              </div>
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  className={iconButton}
                  disabled={pending || i === 0}
                  onClick={() => run(() => moveInBig3(album.albumId, -1))}
                  aria-label={`Move ${album.title} up`}
                >
                  <Chevron up />
                </button>
                <button
                  type="button"
                  className={iconButton}
                  disabled={pending || i === albums.length - 1}
                  onClick={() => run(() => moveInBig3(album.albumId, 1))}
                  aria-label={`Move ${album.title} down`}
                >
                  <Chevron />
                </button>
                <button
                  type="button"
                  className={iconButton}
                  disabled={pending}
                  onClick={() => run(() => removeFromBig3(album.albumId))}
                  aria-label={`Remove ${album.title} from your Big 3`}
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
      {error && <Alert>{error}</Alert>}
    </section>
  );
}

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={up ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
