"use client";

import { useState, useTransition } from "react";
import { deleteReview, saveReview } from "@/lib/actions/ratings";
import { REVIEW_MAX_LENGTH } from "@/lib/music/limits";
import { Button } from "@/components/ui/button";

/**
 * Writes, edits or deletes the user's review. With the album rated, the text is
 * optional: publishing it empty posts a rating-only review.
 */
export function ReviewEditor({
  albumId,
  review,
  hasRating,
}: {
  albumId: string;
  /** The user's current review, or null if they haven't posted one. */
  review: { body: string | null } | null;
  hasRating: boolean;
}) {
  const posted = review !== null;
  const initialBody = review?.body ?? null;
  const [open, setOpen] = useState(posted);
  const [body, setBody] = useState(initialBody ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const trimmed = body.trim();
  const unchanged = posted && trimmed === (initialBody ?? "").trim();
  const canPublish = Boolean(trimmed) || hasRating;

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
        placeholder={hasRating ? "What did you think? (optional)" : "What did you think?"}
        className="w-full resize-y rounded-lg border border-line-strong bg-transparent p-3 text-base outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
      />
      {hasRating && !trimmed && (
        <p className="text-xs text-muted">Leave it empty to post just your rating.</p>
      )}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted tabular-nums">
          {body.length}/{REVIEW_MAX_LENGTH}
        </span>
        <div className="flex items-center gap-2">
          {saved && unchanged && (
            <span role="status" className="text-xs text-emerald-600 dark:text-emerald-400">
              Saved
            </span>
          )}
          {posted ? (
            <Button variant="ghost" className="h-9 px-3" onClick={handleDelete} disabled={pending}>
              Delete
            </Button>
          ) : (
            <Button variant="ghost" className="h-9 px-3" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
          )}
          <Button className="h-9 px-4" onClick={handleSave} disabled={pending || !canPublish || unchanged}>
            {pending ? "Saving…" : posted ? "Update" : "Publish"}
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
