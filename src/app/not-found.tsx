import type { Metadata } from "next";
import Link from "next/link";
import { primaryActionClass, secondaryActionClass, StatusPage } from "@/components/status-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title="This page isn't in our collection"
      actions={
        <>
          <Link href="/" className={primaryActionClass}>
            Go home
          </Link>
          <Link href="/search" className={secondaryActionClass}>
            Search music
          </Link>
        </>
      }
    >
      <p>The link may be broken, or the album, artist or profile may have moved. Try searching for it instead.</p>
    </StatusPage>
  );
}
