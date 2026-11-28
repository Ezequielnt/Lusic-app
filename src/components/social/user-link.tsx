import Link from "next/link";
import type { PublicUser } from "@/lib/social/profiles";

export function profileHref(user: Pick<PublicUser, "username">) {
  return user.username ? `/u/${user.username}` : null;
}

/** A user's display name, linked to their profile when they have a username. */
export function UserLink({ user, className = "font-medium" }: { user: PublicUser; className?: string }) {
  const href = profileHref(user);
  if (!href) return <span className={className}>{user.name}</span>;
  return (
    <Link href={href} className={`${className} hover:underline underline-offset-4`}>
      {user.name}
    </Link>
  );
}
