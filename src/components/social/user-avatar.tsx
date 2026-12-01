import Image from "next/image";
import { avatarUrl } from "@/lib/avatar";
import { ArtistAvatar } from "@/components/music/artist-avatar";

/**
 * A user's profile photo, or their initials when they haven't set one.
 * `px` is the rendered size in CSS pixels; a 2x image is requested for sharp screens.
 */
export function UserAvatar({
  name,
  image,
  px,
  className = "",
}: {
  name: string;
  image?: string | null;
  px: number;
  className?: string;
}) {
  const src = avatarUrl(image, px * 2);
  if (!src) return <ArtistAvatar name={name} className={className} />;
  return (
    <Image
      src={src}
      alt=""
      width={px}
      height={px}
      unoptimized
      className={`aspect-square shrink-0 rounded-full bg-surface-strong object-cover ${className}`}
    />
  );
}
