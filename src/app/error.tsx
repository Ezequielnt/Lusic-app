"use client"; // Error boundaries must be Client Components.

import Link from "next/link";
import { useEffect } from "react";
import { primaryActionClass, secondaryActionClass, StatusPage } from "@/components/status-page";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Next.js attaches a digest to server errors so they can be matched in the server logs.
  const digest = typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : null;

  return (
    <StatusPage
      code="Oops"
      title="Something went wrong"
      actions={
        <>
          <button type="button" onClick={() => retry()} className={primaryActionClass}>
            Try again
          </button>
          <Link href="/" className={secondaryActionClass}>
            Go home
          </Link>
        </>
      }
    >
      <p>This page hit an unexpected error. Trying again usually fixes it. If it keeps happening, come back in a few minutes.</p>
      {digest && <p className="mt-3 font-mono text-xs">Error reference: {digest}</p>}
    </StatusPage>
  );
}
