"use client";

import { useState, useTransition } from "react";
import { deleteListen, logListen } from "@/lib/actions/diary";
import type { OwnListen } from "@/lib/social/diary";
import { DIARY_LIMITS } from "@/lib/social/limits";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatDay } from "./format";

/** Today in the browser's time zone, as YYYY-MM-DD. */
function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** "Log a listen" on the album page, plus the user's own listens of the album. */
export function ListenLog({ albumId, listens }: { albumId: string; listens: OwnListen[] }) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function openForm() {
    setDay(localToday());
    setNote("");
    setError(null);
    setOpen(true);
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await logListen(albumId, day, note);
      if (result.ok) setOpen(false);
      else setError(result.error);
    });
  }

  function remove(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await deleteListen(id);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      {open ? (
        <div className="flex flex-col gap-2 rounded-lg border border-line p-3">
          <label htmlFor="listen-day" className="text-sm font-medium">
            Listened on
          </label>
          <input
            id="listen-day"
            type="date"
            value={day}
            max={localToday()}
            onChange={(event) => setDay(event.target.value)}
            className="h-10 rounded-lg border border-line-strong bg-transparent px-3 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
          />
          <label htmlFor="listen-note" className="text-sm font-medium">
            Note <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="listen-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            maxLength={DIARY_LIMITS.note}
            placeholder="Where, how, what stood out…"
            className="w-full resize-y rounded-lg border border-line-strong bg-transparent p-2 text-base outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button onClick={save} disabled={pending || !day}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="secondary" className="w-full" onClick={openForm}>
          {listens.length > 0 ? "Log a relisten" : "Log a listen"}
        </Button>
      )}

      {listens.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Your listens
          </p>
          <ul className="flex flex-col">
            {listens.map((entry) => (
              <li key={entry.id} className="flex items-start gap-2 py-1 text-sm">
                <div className="min-w-0 flex-1">
                  <time dateTime={entry.listenedOn} className="font-medium tabular-nums">
                    {formatDay(entry.listenedOn)}
                  </time>
                  {entry.note && <p className="break-words text-muted">{entry.note}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => remove(entry.id)}
                  disabled={pending}
                  aria-label={`Remove your listen of ${formatDay(entry.listenedOn)}`}
                  title="Remove"
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground disabled:opacity-40"
                >
                  <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
