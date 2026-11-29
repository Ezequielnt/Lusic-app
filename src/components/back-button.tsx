"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

// Pages visited in this tab since the app loaded. If the user landed straight
// on a page (from a link or a reload), there's no in-app page to go back to,
// so the button goes home instead of leaving Lusic.
let visitedPages = 0;

/** Header button that returns to the previous page. Hidden on the home page. */
export function BackButton() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    visitedPages += 1;
  }, [pathname]);

  if (pathname === "/") return null;

  return (
    <button
      type="button"
      onClick={() => (visitedPages > 1 ? router.back() : router.push("/"))}
      aria-label="Go back"
      title="Go back"
      className="-ml-2 flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
