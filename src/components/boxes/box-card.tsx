import Link from "next/link";
import type { BoxSummary } from "@/lib/social/boxes";
import { Cover } from "@/components/music/cover";
import { HeartIcon } from "@/components/social/like-button";
import { UserLink } from "@/components/social/user-link";

/** A box preview: its first covers fanned out like records in a crate. */
export function BoxCard({ box, showAuthor = true }: { box: BoxSummary; showAuthor?: boolean }) {
  const slots = Array.from({ length: 4 }, (_, i) => box.covers[i] ?? null);

  return (
    <article className="group flex flex-col gap-2.5">
      <Link href={`/box/${box.id}`} className="block rounded-lg bg-surface p-2 transition group-hover:bg-surface-strong">
        <div className="flex" aria-hidden="true">
          {slots.map((cover, i) => (
            <div
              key={i}
              className="relative w-1/3 shrink-0 shadow-[2px_0_6px_rgba(0,0,0,0.25)] first:ml-0 -ml-[11%]"
              style={{ zIndex: 4 - i }}
            >
              {cover ? (
                <Cover src={cover.url} alt="" size={250} className="rounded-sm" />
              ) : (
                <div className="aspect-square rounded-sm bg-surface-strong" />
              )}
            </div>
          ))}
        </div>
      </Link>
      <div className="min-w-0">
        <Link
          href={`/box/${box.id}`}
          className="line-clamp-2 font-medium leading-snug underline-offset-4 hover:underline"
        >
          {box.title}
        </Link>
        <p className="flex min-w-0 items-center gap-1 text-xs text-muted">
          <span className="truncate">
            {showAuthor && (
              <>
                by <UserLink user={box.author} className="text-foreground" /> ·{" "}
              </>
            )}
            {box.albumCount} album{box.albumCount === 1 ? "" : "s"}
          </span>
          <span className="flex shrink-0 items-center gap-0.5" title={likesLabel(box.likeCount)}>
            · <HeartIcon filled={box.likeCount > 0} className="size-3" />
            <span className="tabular-nums">{box.likeCount}</span>
            <span className="sr-only">{likesLabel(box.likeCount)}</span>
          </span>
        </p>
      </div>
    </article>
  );
}

export function BoxGrid({ boxes, showAuthor = true }: { boxes: BoxSummary[]; showAuthor?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
      {boxes.map((box) => (
        <li key={box.id}>
          <BoxCard box={box} showAuthor={showAuthor} />
        </li>
      ))}
    </ul>
  );
}

export function BoxIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 9h17v10a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V9Z" />
      <path d="M6 9V5.5M10 9V4.5M14 9V5M18 9V6" strokeLinecap="round" />
      <path d="M9.5 13.5h5" strokeLinecap="round" />
    </svg>
  );
}

export function likesLabel(count: number) {
  return `${count} like${count === 1 ? "" : "s"}`;
}
