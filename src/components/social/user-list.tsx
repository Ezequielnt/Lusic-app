import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicUser } from "@/lib/social/profiles";
import { UserAvatar } from "./user-avatar";
import { profileHref } from "./user-link";

export function UserList<T extends PublicUser>({
  users,
  empty,
  action,
}: {
  users: T[];
  empty: string;
  /** Rendered at the end of each row, outside the profile link (e.g. a follow button). */
  action?: (user: T) => ReactNode;
}) {
  if (users.length === 0) return <p className="py-6 text-sm text-muted">{empty}</p>;

  return (
    <ul className="divide-y divide-line">
      {users.map((user) => {
        const content = (
          <>
            <UserAvatar name={user.name} className="size-10 text-sm" />
            <div className="min-w-0">
              <p className="truncate font-medium">{user.name}</p>
              {user.username && <p className="truncate text-sm text-muted">@{user.username}</p>}
            </div>
          </>
        );
        const href = profileHref(user);
        const row = href ? (
          <Link
            href={href}
            className="-mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-3 hover:bg-surface"
          >
            {content}
          </Link>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3 py-3">{content}</div>
        );
        const trailing = action?.(user);
        return (
          <li key={user.id}>
            {trailing ? (
              <div className="flex items-center gap-3">
                {row}
                <div className="shrink-0">{trailing}</div>
              </div>
            ) : (
              row
            )}
          </li>
        );
      })}
    </ul>
  );
}
