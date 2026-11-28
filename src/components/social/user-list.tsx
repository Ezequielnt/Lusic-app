import Link from "next/link";
import type { PublicUser } from "@/lib/social/profiles";
import { ArtistAvatar } from "@/components/music/artist-avatar";
import { profileHref } from "./user-link";

export function UserList({ users, empty }: { users: PublicUser[]; empty: string }) {
  if (users.length === 0) return <p className="py-6 text-sm text-zinc-500">{empty}</p>;

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {users.map((user) => {
        const content = (
          <>
            <ArtistAvatar name={user.name} className="size-10 text-sm" />
            <div className="min-w-0">
              <p className="truncate font-medium">{user.name}</p>
              {user.username && <p className="truncate text-sm text-zinc-500">@{user.username}</p>}
            </div>
          </>
        );
        const href = profileHref(user);
        return (
          <li key={user.id}>
            {href ? (
              <Link
                href={href}
                className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                {content}
              </Link>
            ) : (
              <div className="flex items-center gap-3 py-3">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
