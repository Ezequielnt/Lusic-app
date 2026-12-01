"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { setLiked, type LikeTarget } from "@/lib/actions/likes";

type LikeState = { liked: boolean; canLike: boolean; signedIn: boolean };

/**
 * Heart toggle for reviews, albums and songs. Counts are never shown: a like is
 * a personal mark. Hidden for the author of a review; signed-out visitors get a
 * link to `signInHref`. `variant="block"` is the full-width album sidebar button.
 */
export function LikeButton({
  target,
  id,
  likes,
  signInHref,
  label: itemLabel,
  variant = "inline",
}: {
  target: LikeTarget;
  id: string;
  likes: LikeState;
  signInHref?: string;
  /** What is being liked, for screen readers ("Like Paranoid Android"). */
  label?: string;
  variant?: "inline" | "block";
}) {
  const [liked, setOptimisticLiked] = useOptimistic(likes.liked);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!likes.canLike) {
    if (variant === "block" || likes.signedIn || !signInHref) return null;
    return (
      <Link
        href={signInHref}
        className="-mx-1.5 inline-flex h-7 items-center rounded-md px-1.5 text-muted hover:text-foreground"
        title="Sign in to like"
        aria-label={`Sign in to like${itemLabel ? ` ${itemLabel}` : ""}`}
      >
        <HeartIcon filled={false} />
      </Link>
    );
  }

  function toggle() {
    const next = !liked;
    setError(null);
    startTransition(async () => {
      setOptimisticLiked(next);
      const result = await setLiked(target, id, next);
      if (!result.ok) setError(result.error);
    });
  }

  const action = `${liked ? "Unlike" : "Like"}${itemLabel ? ` ${itemLabel}` : ""}`;
  const errorText = error && (
    <span role="alert" className="text-xs text-red-600 dark:text-red-400">
      {error}
    </span>
  );

  if (variant === "block") {
    return (
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          aria-pressed={liked}
          className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition disabled:opacity-50 ${
            liked ? "border-accent bg-accent/10 text-accent hover:bg-accent/15" : "border-line-strong hover:bg-surface"
          }`}
        >
          <HeartIcon filled={liked} />
          {liked ? "Liked" : "Like"}
        </button>
        {errorText}
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={liked}
        aria-label={action}
        title={action}
        className={`-mx-1.5 inline-flex h-7 items-center rounded-md px-1.5 transition hover:bg-surface ${
          liked ? "text-accent" : "text-muted hover:text-foreground"
        }`}
      >
        <HeartIcon filled={liked} />
      </button>
      {errorText}
    </span>
  );
}

export function HeartIcon({ filled, className = "size-4" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />
    </svg>
  );
}

/** The small filled heart next to someone's stars when they like the album. */
export function LikedMark({ className = "size-3.5" }: { className?: string }) {
  return (
    <span className="inline-flex text-accent" title="Liked this album">
      <HeartIcon filled className={className} />
      <span className="sr-only">Liked</span>
    </span>
  );
}
