/** Initials placeholder: MusicBrainz does not provide artist photos. */
export function ArtistAvatar({ name, className = "" }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return (
    <div
      aria-hidden="true"
      className={`flex aspect-square shrink-0 items-center justify-center rounded-full bg-zinc-200 font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 ${className}`}
    >
      {initials || "?"}
    </div>
  );
}
