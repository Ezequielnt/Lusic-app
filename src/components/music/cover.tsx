"use client";

import Image from "next/image";
import { useState } from "react";

/** Album cover from the Cover Art Archive, with a placeholder when none exists. */
export function Cover({
  src,
  alt,
  size,
  priority = false,
  className = "",
}: {
  src: string;
  alt: string;
  size: number;
  priority?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative aspect-square overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800 ${className}`}
    >
      {failed ? (
        <div className="flex size-full items-center justify-center text-zinc-400" aria-label={alt} role="img">
          <svg viewBox="0 0 24 24" className="size-1/3" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
        </div>
      ) : (
        // Cover Art Archive redirects to archive.org; images are served as-is.
        <Image
          src={src}
          alt={alt}
          width={size}
          height={size}
          unoptimized
          priority={priority}
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      )}
    </div>
  );
}
