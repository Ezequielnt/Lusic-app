import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { DONATE_URL, SOURCE_URL } from "@/lib/site";

const linkClass = "hover:text-foreground underline-offset-4 hover:underline";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="inline-flex items-center gap-1.5 align-middle font-display font-bold text-foreground">
            <LogoMark className="size-5" />
            Lusic
          </span>{" "}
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
    </footer>
  );
}
