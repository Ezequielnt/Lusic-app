import { ArtistAvatar } from "@/components/music/artist-avatar";

/** A user's initials in a circle. Profile photos are not supported for now. */
export function UserAvatar({ name, className = "" }: { name: string; className?: string }) {
  return <ArtistAvatar name={name} className={className} />;
}
