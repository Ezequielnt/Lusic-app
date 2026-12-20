import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { getNotifications, getNotificationsSeenAt, type Notification } from "@/lib/social/notifications";
import { ListSkeleton } from "@/components/social/list-skeleton";
import { RelativeTime } from "@/components/social/relative-time";
import { UserAvatar } from "@/components/social/user-avatar";
import { UserLink } from "@/components/social/user-link";
import { MarkSeen, NotificationRow } from "@/components/notifications/mark-seen";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 sm:py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
        <p className="text-sm text-muted">New followers, likes on your reviews and boxes, and comments on your boxes.</p>
      </div>
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <NotificationList />
      </Suspense>
    </main>
  );
}

async function NotificationList() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/notifications");

  const [items, seenAt] = await Promise.all([
    getNotifications(session.user.id),
    getNotificationsSeenAt(session.user.id),
  ]);
  const isUnread = (item: Notification) => !seenAt || item.at > seenAt;

  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-line p-4 text-sm text-muted">
        Nothing yet. When someone follows you, likes your reviews or boxes, or comments on a box, it shows up here.
      </p>
    );
  }

  return (
    <>
      <MarkSeen unread={items.some(isUnread)} />
      <ul className="flex flex-col gap-1">
        {items.map((item) => (
          <NotificationRow key={notificationKey(item)} unread={isUnread(item)}>
            <UserAvatar name={item.actor.name} className="size-9 shrink-0 text-xs" />
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-sm leading-snug">
                <UserLink user={item.actor} /> <Message item={item} />
              </p>
              {item.kind === "box_comment" && (
                <p className="line-clamp-2 break-words text-sm text-muted">“{item.excerpt}”</p>
              )}
              <RelativeTime date={item.at} />
            </div>
          </NotificationRow>
        ))}
      </ul>
    </>
  );
}

const linkClass = "font-medium underline-offset-4 hover:underline";

function Message({ item }: { item: Notification }) {
  switch (item.kind) {
    case "follow":
      return <>started following you.</>;
    case "review_like":
      return (
        <>
          liked your{" "}
          <Link href={`/review/${item.reviewId}`} className={linkClass}>
            review of {item.album.title}
          </Link>
          .
        </>
      );
    case "box_like":
      return (
        <>
          liked your box{" "}
          <Link href={`/box/${item.box.id}`} className={linkClass}>
            {item.box.title}
          </Link>
          .
        </>
      );
    case "box_comment":
      return (
        <>
          commented on your box{" "}
          <Link href={`/box/${item.box.id}#comments`} className={linkClass}>
            {item.box.title}
          </Link>
          .
        </>
      );
  }
}

function notificationKey(item: Notification) {
  const target =
    item.kind === "review_like" ? item.reviewId : item.kind === "follow" ? "" : `${item.box.id}:${item.at.getTime()}`;
  return `${item.kind}:${item.actor.id}:${target}`;
}
