import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { countUnreadNotifications } from "@/lib/social/notifications";
import { UserAvatar } from "@/components/social/user-avatar";
import { BackButton } from "@/components/back-button";
import { LogoMark } from "@/components/logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <div className="flex items-center gap-1">
          {/* Reads the URL, so it renders behind its own boundary. */}
          <Suspense fallback={null}>
            <BackButton />
          </Suspense>
          <Link href="/" className="flex items-center rounded-lg p-1" aria-label="Lusic home">
            <LogoMark className="size-8" />
          </Link>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/feed" className="hidden rounded-lg px-3 py-2 text-sm hover:bg-surface sm:block">
            Feed
          </Link>
          <Link href="/boxes" className="hidden rounded-lg px-3 py-2 text-sm hover:bg-surface sm:block">
            Boxes
          </Link>
          {/* The session is read per request, so it streams in behind this boundary. */}
          <Suspense fallback={<div className="h-9 w-28" />}>
            <UserNav />
          </Suspense>
          <Suspense fallback={null}>
            <NotificationBell />
          </Suspense>
          <Link
            href="/settings"
            aria-label="Settings"
            title="Settings"
            className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}

async function UserNav() {
  const session = await getSession();

  if (!session) {
    return (
      <nav className="flex items-center gap-1 text-sm">
        {/* On phones, "Sign in" lives in the bottom nav. */}
        <Link href="/sign-in" className="hidden rounded-lg px-3 py-2 hover:bg-surface sm:block">
          Sign in
        </Link>
        <Link
          href="/sign-up"
          className="rounded-lg bg-accent px-3 py-2 font-medium text-on-accent hover:opacity-90"
        >
          Sign up
        </Link>
      </nav>
    );
  }

  const { user } = session;
  // On phones these links live in the bottom nav.
  return (
    <nav className="hidden items-center gap-1 text-sm sm:flex">
      <Link href="/friends" className="rounded-lg px-3 py-2 hover:bg-surface">
        Friends
      </Link>
      <Link
        href={user.username ? `/u/${user.username}` : "/settings/profile"}
        aria-label="Your profile"
        title={user.username ? `@${user.username}` : user.name}
        className="rounded-full p-0.5 hover:ring-2 hover:ring-line-strong"
      >
        <UserAvatar name={user.name} className="size-8 text-xs" />
      </Link>
    </nav>
  );
}

/** Bell linking to /notifications, with the unread count. Signed-in users only. */
async function NotificationBell() {
  const session = await getSession();
  if (!session) return null;
  const unread = await countUnreadNotifications(session.user.id);
  const label = unread > 0 ? `Notifications (${unread >= 10 ? "9+" : unread} new)` : "Notifications";

  return (
    <Link
      href="/notifications"
      aria-label={label}
      title={label}
      className="relative flex size-9 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {unread > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-on-accent tabular-nums">
          {unread >= 10 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
