"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addBoxComment, deleteBoxComment } from "@/lib/actions/box-comments";
import { BOX_LIMITS } from "@/lib/social/limits";
import { Button } from "@/components/ui/button";

/** Comment form under a box. Signed-out visitors get a sign-in link instead. */
export function BoxCommentForm({ boxId, signedIn }: { boxId: string; signedIn: boolean }) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <p className="text-sm text-muted">
        <Link href={`/sign-in?next=/box/${boxId}`} className="font-medium text-accent underline-offset-4 hover:underline">
          Sign in
        </Link>{" "}
        to leave a comment.
      </p>
    );
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await addBoxComment(boxId, body);
      if (result.ok) setBody("");
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor="box-comment" className="sr-only">
        Add a comment
      </label>
      <textarea
        id="box-comment"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={3}
        maxLength={BOX_LIMITS.comment}
        placeholder="Add a comment…"
        className="w-full resize-y rounded-lg border border-line-strong bg-transparent p-3 text-base outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted tabular-nums">
          {body.length}/{BOX_LIMITS.comment}
        </span>
        <Button type="submit" className="h-9 px-4" disabled={pending || !body.trim()}>
          {pending ? "Posting…" : "Post"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}

/** Delete control for a comment, with an inline "are you sure" step. */
export function DeleteCommentButton({ commentId }: { commentId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const linkClass = "text-xs text-muted underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50";

  if (!confirming) {
    return (
      <button type="button" className={linkClass} onClick={() => setConfirming(true)}>
        Delete
      </button>
    );
  }

  return (
    <span className="flex items-center gap-2 text-xs">
      <span className="text-muted">Delete this comment?</span>
      <button
        type="button"
        disabled={pending}
        className="font-medium text-red-600 underline-offset-4 hover:underline disabled:opacity-50 dark:text-red-400"
        onClick={() =>
          startTransition(async () => {
            const result = await deleteBoxComment(commentId);
            if (!result.ok) setError(result.error);
          })
        }
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      <button type="button" disabled={pending} className={linkClass} onClick={() => setConfirming(false)}>
        Cancel
      </button>
      {error && (
        <span role="alert" className="text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </span>
  );
}
