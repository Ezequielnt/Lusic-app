"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { setAlbumInBox } from "@/lib/actions/boxes";
import { BoxIcon } from "./box-card";

type Choice = { id: string; title: string; contains: boolean };

/** Album page control: toggle the album in any of your boxes, or start a new one. */
export function AddToBox({ albumMbid, choices }: { albumMbid: string; choices: Choice[] }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(choices);
  const count = optimistic.filter((choice) => choice.contains).length;

  function toggle(choice: Choice) {
    setError(null);
    startTransition(async () => {
      setOptimistic(optimistic.map((c) => (c.id === choice.id ? { ...c, contains: !c.contains } : c)));
      const result = await setAlbumInBox(choice.id, albumMbid, !choice.contains);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line-strong text-sm font-medium hover:bg-surface"
      >
        <BoxIcon />
        {count > 0 ? `In ${count} of your boxes` : "Add to a box"}
      </button>
      {open && (
        <div className="flex flex-col rounded-lg border border-line p-1">
          {optimistic.map((choice) => (
            <label
              key={choice.id}
              className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-surface"
            >
              <input
                type="checkbox"
                checked={choice.contains}
                onChange={() => toggle(choice)}
                className="size-4 accent-[var(--accent)]"
              />
              <span className="min-w-0 flex-1 truncate">{choice.title}</span>
            </label>
          ))}
          <Link
            href={`/boxes/new?album=${albumMbid}`}
            className="rounded-md px-2 py-2 text-sm font-medium text-accent hover:bg-surface"
          >
            + New box with this album
          </Link>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
