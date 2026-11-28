import Link from "next/link";
import { Suspense } from "react";
import { getSession } from "@/lib/session";
import { SignOutButton } from "@/components/auth/sign-out-button";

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
    <nav className="flex items-center gap-2 text-sm">
      <span className="max-w-[10rem] truncate text-zinc-600 dark:text-zinc-400">
        {user.username ? `@${user.username}` : user.name}
      </span>
      <SignOutButton />
    </nav>
  );
}
