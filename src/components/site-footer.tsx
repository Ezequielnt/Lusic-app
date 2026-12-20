import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { DONATE_URL, SOURCE_URL } from "@/lib/site";

const linkClass = "hover:text-foreground underline-offset-4 hover:underline";

/**
 * Collapsible footer: a single slim line until opened, so it stays out of the way
 * (above all on phones, where the bottom nav already takes space). A native
 * <details>, so it works without JavaScript and with the keyboard.
 */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <details className="group mx-auto w-full max-w-5xl px-4 text-sm text-muted">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-3 hover:text-foreground [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-1.5 font-display font-bold text-foreground">
            <LogoMark className="size-5" />
            Lusic
          </span>
          <span className="inline-flex items-center gap-1 text-xs">
            About, privacy &amp; more
            <svg
              viewBox="0 0 24 24"
              className="size-4 transition-transform group-open:rotate-180"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </summary>
        <div className="flex flex-col gap-3 pb-6 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Non-profit and open source. Music data from{" "}
            <a href="https://musicbrainz.org" className={linkClass}>
              MusicBrainz
            </a>
            .
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/about" className={linkClass}>
              About
            </Link>
            <Link href="/privacy" className={linkClass}>
              Privacy
            </Link>
            <Link href="/terms" className={linkClass}>
              Terms
            </Link>
            <a href={SOURCE_URL} className={linkClass}>
              Source code
            </a>
            {DONATE_URL && (
              <a href={DONATE_URL} className="font-medium text-accent underline-offset-4 hover:underline">
                Donate
              </a>
            )}
          </nav>
        </div>
      </details>
    </footer>
  );
}
