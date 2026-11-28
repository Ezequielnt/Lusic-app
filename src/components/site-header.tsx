import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { ArtistAvatar } from "@/components/music/artist-avatar";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-background/80 backdrop-blur dark:border-zinc-800">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Lusic
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/search"
            aria-label="Search"
            className="flex size-9 items-center justify-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
          </Link>
          {/* The session is read per request, so it streams in behind this boundary. */}
          <Suspense fallback={<div className="h-9 w-28" />}>
            <UserNav />
          </Suspense>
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
        <Link href="/sign-in" className="rounded-lg px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-900">
          Sign in
        </Link>
        <Link
          href="/sign-up"
          className="rounded-lg bg-foreground px-3 py-2 font-medium text-background hover:opacity-90"
        >
          Sign up
        </Link>
      </nav>
    );
  }

  const { user } = session;
  return (
    <nav className="flex items-center gap-1 text-sm">
      <Link href="/feed" className="rounded-lg px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-900">
        Feed
      </Link>
      <Link
        href={user.username ? `/u/${user.username}` : "/settings/profile"}
        aria-label="Your profile"
        title={user.username ? `@${user.username}` : user.name}
        className="rounded-full p-0.5 hover:ring-2 hover:ring-zinc-300 dark:hover:ring-zinc-700"
      >
        <ArtistAvatar name={user.name} className="size-8 text-xs" />
      </Link>
    </nav>
  );
}
