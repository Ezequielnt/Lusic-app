"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { auth } from "@/lib/auth";
import { RATINGS_TAG } from "@/lib/music/discover";
import { getSession } from "@/lib/session";
import { consumeLimit, TOO_FAST } from "@/lib/rate-limit";
import type { ActionResult } from "./ratings";

/**
 * Permanently deletes the signed-in user's account after checking their password.
 * Ratings, reviews, follows and sessions cascade from the user row.
 */
export async function deleteAccount(password: unknown): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "You need to sign in first." };
  if (typeof password !== "string" || password.length === 0 || password.length > 256) {
    return { ok: false, error: "Enter your password to confirm." };
  }
  // Stops password guessing from a stolen session.
  if (!(await consumeLimit("deleteAccount", session.user.id))) return { ok: false, error: TOO_FAST };

  try {
    // nextCookies() clears the session cookie on the response.
    await auth.api.deleteUser({ body: { password }, headers: await headers() });
  } catch (error) {
    if (error instanceof APIError && error.body?.code === "INVALID_PASSWORD") {
      return { ok: false, error: "That password is not right." };
    }
    return { ok: false, error: "Something went wrong. Please try again." };
  }

  updateTag(RATINGS_TAG); // their ratings no longer count in the rankings
  return { ok: true };
}
