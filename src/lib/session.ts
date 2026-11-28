import "server-only";
import { headers } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "./auth";

/**
 * Returns the current session (or null) for this request.
 * Callers must render behind a <Suspense> boundary.
 * Wrapped in React `cache` so several components can call it per request.
 */
export const getSession = cache(async () => {
  // Better Auth reads the clock and random values while validating the session,
  // which Next.js forbids during prerendering. Wait for the real request first.
  await connection();
  return auth.api.getSession({ headers: await headers() });
});
