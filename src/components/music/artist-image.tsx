"use client";

import Image from "next/image";
import { useState } from "react";
import { coverArtUrl } from "@/lib/music/cover-art";
import { ArtistAvatar } from "./artist-avatar";

/**
 * Round artist picture. MusicBrainz has no artist photos, so it shows the
 * cover of the artist's most recent release, falling back to older releases
 * when a cover is missing, and to initials when none load.
 */
export function ArtistImage({
  name,
  releaseMbids,
  size,
  priority = false,
  className = "",
}: {
  name: string;
  releaseMbids: string[];
  size: 250 | 500;
  priority?: boolean;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const mbid = releaseMbids[index];

  if (!mbid) return <ArtistAvatar name={name} className={className} />;

  return (
    <div className={`relative aspect-square shrink-0 overflow-hidden rounded-full bg-surface-strong ${className}`}>
      <Image
        key={mbid}
        src={coverArtUrl(mbid, size)}
        alt={`Picture of ${name}`}
        fill
        sizes={`${size}px`}
        unoptimized
        priority={priority}
        onError={() => setIndex((i) => i + 1)}
        className="object-cover"
      />
    </div>
  );
}
