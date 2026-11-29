"use client";

import { useState } from "react";
import type { AlbumDescription as Description } from "@/lib/music/description";

/** Wikipedia summary, clamped to a few lines with a "More" toggle. */
export function AlbumDescription({ description }: { description: Description }) {
  const [expanded, setExpanded] = useState(false);
  const long = description.text.length > 320;

  return (
    <div className="flex flex-col gap-1.5">
      <p className={`text-sm leading-relaxed text-pretty ${expanded || !long ? "" : "line-clamp-4"}`}>
        {description.text}
      </p>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        {long && (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {expanded ? "Less" : "More"}
          </button>
        )}
        <span>
          From{" "}
          <a
            href={description.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            Wikipedia
          </a>
          , under{" "}
          <a
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            CC BY-SA 4.0
          </a>
        </span>
      </p>
    </div>
  );
}
