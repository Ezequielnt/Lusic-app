"use client"; // Error boundaries must be Client Components.

import { useEffect } from "react";
import { primaryActionClass, StatusPage } from "@/components/status-page";
import "./globals.css";

/**
 * Shown when the root layout itself fails. It replaces the whole document,
 * so it brings its own <html>, <body> and styles (no header or fonts).
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>Something went wrong · Lusic</title>
        <StatusPage
          code="Oops"
          title="Lusic is having trouble"
          actions={
            <button type="button" onClick={() => retry()} className={primaryActionClass}>
              Try again
            </button>
          }
        >
          <p>Something went wrong while loading the app. Please try again in a moment.</p>
        </StatusPage>
      </body>
    </html>
  );
}
