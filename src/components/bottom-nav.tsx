"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type Item = { href: string; label: string; icon: ReactNode; active: (pathname: string) => boolean };

const iconProps = {
  viewBox: "0 0 24 24",
  className: "size-6",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const icons = {
  home: (
    <svg {...iconProps}>
      <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
    </svg>
  ),
  search: (
    <svg {...iconProps}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  ),
  boxes: (
    <svg {...iconProps}>
      <path d="M3.5 9h17v10a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V9Z" />
      <path d="M6 9V5.5M10 9V4.5M14 9V5M18 9V6M9.5 13.5h5" />
    </svg>
  ),
  feed: (
    <svg {...iconProps}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 12.5h8M8 16h5" />
    </svg>
  ),
  friends: (
    <svg {...iconProps}>
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19c.6-3 2.8-4.7 5.5-4.7s4.9 1.7 5.5 4.7" />
      <path d="M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14.6c1.6.6 2.7 2.1 3 4.4" />
    </svg>
  ),
  profile: (
    <svg {...iconProps}>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </svg>
  ),
};

/**
 * Fixed bottom navigation for phones (hidden from the `sm` breakpoint up,
 * where the header holds these links). `username` is null for guests.
 */
export function BottomNav({ signedIn, username }: { signedIn: boolean; username: string | null }) {
  const pathname = usePathname();
  const profileHref = !signedIn ? "/sign-in" : username ? `/u/${username}` : "/settings/profile";

  const items: Item[] = [
    { href: "/", label: "Home", icon: icons.home, active: (p) => p === "/" },
    { href: "/search", label: "Search", icon: icons.search, active: (p) => p.startsWith("/search") },
    {
      href: "/boxes",
      label: "Boxes",
      icon: icons.boxes,
      active: (p) => p.startsWith("/boxes") || p.startsWith("/box/"),
    },
    { href: "/feed", label: "Feed", icon: icons.feed, active: (p) => p.startsWith("/feed") },
    ...(signedIn
      ? [{ href: "/friends", label: "Friends", icon: icons.friends, active: (p: string) => p.startsWith("/friends") }]
      : []),
    {
      href: profileHref,
      label: signedIn ? "Profile" : "Sign in",
      icon: icons.profile,
      active: (p) =>
        signedIn
          ? (username !== null && (p === `/u/${username}` || p.startsWith(`/u/${username}/`))) || p.startsWith("/settings/profile")
          : p === "/sign-in" || p === "/sign-up",
    },
  ];

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <ul className={`mx-auto grid h-16 max-w-md ${items.length > 5 ? "grid-cols-6" : "grid-cols-5"}`}>
        {items.map((item) => {
          const active = item.active(pathname);
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? "text-accent" : "text-muted hover:text-foreground"
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
