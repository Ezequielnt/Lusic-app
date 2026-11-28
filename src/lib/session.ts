import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "./auth";

/**
 * Returns the current session (or null) for this request.
 * Reads request headers, so callers must render behind a <Suspense> boundary.
 * Wrapped in React `cache` so several components can call it per request.
 */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});
