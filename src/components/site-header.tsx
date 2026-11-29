import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { ArtistAvatar } from "@/components/music/artist-avatar";
import { BackButton } from "@/components/back-button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <div className="flex items-center gap-1">
          {/* Reads the URL, so it renders behind its own boundary. */}
          <Suspense fallback={null}>
            <BackButton />
          </Suspense>
          <Link href="/" className="font-display text-xl font-bold tracking-tight" aria-label="Lusic home">
            Lusic<span className="text-accent">.</span>
          </Link>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/boxes" className="hidden rounded-lg px-3 py-2 text-sm hover:bg-surface sm:block">
            Boxes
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
      <Link href="/feed" className="rounded-lg px-3 py-2 hover:bg-surface">
        Feed
      </Link>
      <Link
        href={user.username ? `/u/${user.username}` : "/settings/profile"}
        aria-label="Your profile"
        title={user.username ? `@${user.username}` : user.name}
        className="rounded-full p-0.5 hover:ring-2 hover:ring-line-strong"
      >
        <ArtistAvatar name={user.name} className="size-8 text-xs" />
      </Link>
    </nav>
  );
}
