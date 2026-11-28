"use client";

import { useState, useTransition } from "react";
import { deleteReview, saveReview } from "@/lib/actions/ratings";
import { REVIEW_MAX_LENGTH } from "@/lib/music/limits";
import { Button } from "@/components/ui/button";

export function ReviewEditor({ albumId, initialBody }: { albumId: string; initialBody: string | null }) {
  const [open, setOpen] = useState(initialBody !== null);
  const [body, setBody] = useState(initialBody ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const trimmed = body.trim();
  const unchanged = trimmed === (initialBody ?? "").trim();

  if (!open) {
    return (
      <Button variant="secondary" className="w-full" onClick={() => setOpen(true)}>
        Write a review
      </Button>
    );
  }

  function handleSave() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await saveReview(albumId, body);
      if (result.ok) setSaved(true);
      else setError(result.error);
    });
  }

  function handleDelete() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await deleteReview(albumId);
      if (result.ok) {
        setBody("");
        setOpen(false);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="review" className="text-sm font-medium">
        Your review
      </label>
      <textarea
        id="review"
        value={body}
        onChange={(event) => {
          setBody(event.target.value);
          setSaved(false);
        }}
        rows={6}
        maxLength={REVIEW_MAX_LENGTH}
        placeholder="What did you think?"
        className="w-full resize-y rounded-lg border border-zinc-300 bg-transparent p-3 text-base outline-none transition focus:border-foreground focus:ring-2 focus:ring-foreground/20 dark:border-zinc-700"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-zinc-500 tabular-nums">
          {body.length}/{REVIEW_MAX_LENGTH}
        </span>
        <div className="flex items-center gap-2">
          {saved && unchanged && (
            <span role="status" className="text-xs text-emerald-600 dark:text-emerald-400">
              Saved
            </span>
          )}
          {initialBody !== null ? (
            <Button variant="ghost" className="h-9 px-3" onClick={handleDelete} disabled={pending}>
              Delete
            </Button>
          ) : (
            <Button variant="ghost" className="h-9 px-3" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
          )}
          <Button className="h-9 px-4" onClick={handleSave} disabled={pending || !trimmed || unchanged}>
            {pending ? "Saving…" : initialBody !== null ? "Update" : "Publish"}
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
