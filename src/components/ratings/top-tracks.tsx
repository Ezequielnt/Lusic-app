"use client";

import { useState, useTransition } from "react";
import { addTopTrack, moveTopTrack, removeTopTrack } from "@/lib/actions/top-tracks";
import type { TopTrack } from "@/lib/music/tracks";
import { Alert } from "@/components/ui/alert";

type Result = { ok: boolean; error?: string };

function useAction() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<Result>) => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Something went wrong.");
    });
  };
  return { error, pending, run };
}

/**
 * Tracklist button that adds a song to (or removes it from) the user's top 3.
 * Shows the song's place when it is in the top 3.
 */
export function TopTrackButton({
  trackId,
  title,
  rank,
  full,
}: {
  trackId: string;
  title: string;
  /** 1–3 when the song is in the top 3. */
  rank: number | null;
  /** The top 3 already has three songs. */
  full: boolean;
}) {
  const { error, pending, run } = useAction();
  const blocked = rank === null && full;
  const label = rank
    ? `Remove ${title} from your top 3 (number ${rank})`
    : blocked
      ? "Your top 3 is full"
      : `Add ${title} to your top 3`;

  return (
    <button
      type="button"
      onClick={() => run(() => (rank ? removeTopTrack(trackId) : addTopTrack(trackId)))}
      disabled={pending || blocked}
      aria-pressed={rank !== null}
      aria-label={label}
      title={error ?? label}
      className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums transition disabled:opacity-40 ${
        rank
          ? "bg-accent text-on-accent hover:opacity-85"
          : `border border-dashed text-muted hover:border-accent hover:text-accent ${error ? "border-red-500" : "border-line-strong"}`
      }`}
    >
      {rank ?? <PlusIcon />}
    </button>
  );
}

/** "Your top 3" card above the tracklist: the picks, best first, to reorder or remove. */
export function TopTracksCard({ picks }: { picks: TopTrack[] }) {
  const { error, pending, run } = useAction();

  return (
    <section className="mb-2 flex flex-col gap-2 rounded-xl border border-line p-3">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">Your top 3</h3>
      {picks.length === 0 ? (
        <p className="text-sm text-muted">
          Pick your three favorite songs with the{" "}
          <span className="inline-flex size-5 translate-y-1 items-center justify-center rounded-full border border-dashed border-line-strong">
            <PlusIcon />
          </span>{" "}
          buttons in the tracklist.
        </p>
      ) : (
        <ol className="flex flex-col">
          {picks.map((pick, i) => (
            <li key={pick.trackId} className="flex items-center gap-3 py-1">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-on-accent tabular-nums">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium" title={pick.title}>
                {pick.title}
              </span>
              <div className="flex shrink-0 items-center">
                <IconButton
                  label={`Move ${pick.title} up`}
                  disabled={pending || i === 0}
                  onClick={() => run(() => moveTopTrack(pick.trackId, -1))}
                >
                  <path d="m6 15 6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                </IconButton>
                <IconButton
                  label={`Move ${pick.title} down`}
                  disabled={pending || i === picks.length - 1}
                  onClick={() => run(() => moveTopTrack(pick.trackId, 1))}
                >
                  <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </IconButton>
                <IconButton
                  label={`Remove ${pick.title} from your top 3`}
                  disabled={pending}
                  onClick={() => run(() => removeTopTrack(pick.trackId))}
                >
                  <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                </IconButton>
              </div>
            </li>
          ))}
        </ol>
      )}
      {error && <Alert>{error}</Alert>}
    </section>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M12 6v12M6 12h12" strokeLinecap="round" />
    </svg>
  );
}
