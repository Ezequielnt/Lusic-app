"use client";

import { useState, useTransition } from "react";
import { removeFromBig3 } from "@/lib/actions/favorites";

/** Small "×" in the corner of a Big 3 cover, so owners can drop an album from their profile. */
export function RemoveFromBig3({ albumId, title }: { albumId: string; title: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const label = error ?? `Remove ${title} from your Big 3`;

  return (
    <button
      type="button"
      onClick={() => {
        setError(null);
        startTransition(async () => {
          const result = await removeFromBig3(albumId);
          if (!result.ok) setError(result.error);
        });
      }}
      disabled={pending}
      aria-label={`Remove ${title} from your Big 3`}
      title={label}
      className={`absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full bg-background/85 text-muted shadow-sm backdrop-blur transition hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 ${
        error ? "ring-2 ring-red-500" : ""
      }`}
    >
      <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
      </svg>
    </button>
  );
}
