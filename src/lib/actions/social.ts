"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { follow, user } from "@/db/schema";
import { PROFILE_LIMITS, USERNAME_PATTERN } from "@/lib/social/limits";
import { getSession } from "@/lib/session";
import type { ActionResult } from "./ratings";
import { consumeLimit, TOO_FAST } from "@/lib/rate-limit";

async function requireUserId() {
  const session = await getSession();
  return session?.user.id ?? null;
}

const notSignedIn: ActionResult = { ok: false, error: "You need to sign in first." };
const failed: ActionResult = { ok: false, error: "Something went wrong. Please try again." };

/** Follows (`following: true`) or unfollows another user. */
export async function setFollowing(targetUserId: string, following: boolean): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("follow", userId))) return { ok: false, error: TOO_FAST };
  if (typeof targetUserId !== "string" || typeof following !== "boolean" || targetUserId.length > 64) {
    return { ok: false, error: "Invalid request." };
  }
  if (targetUserId === userId) return { ok: false, error: "You can't follow yourself." };

  try {
    if (following) {
      await db.insert(follow).values({ followerId: userId, followingId: targetUserId }).onConflictDoNothing();
    } else {
      await db
        .delete(follow)
        .where(and(eq(follow.followerId, userId), eq(follow.followingId, targetUserId)));
    }
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

export type ProfileInput = { name: string; username: string; bio: string };

/** Updates the current user's public profile. */
export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("profile", userId))) return { ok: false, error: TOO_FAST };
  if (!input || typeof input.name !== "string" || typeof input.username !== "string" || typeof input.bio !== "string") {
    return { ok: false, error: "Invalid request." };
  }

  const name = input.name.trim();
  // Same normalization as Better Auth's username plugin: stored lowercase.
  const username = input.username.trim().toLowerCase();
  const bio = input.bio.trim();

  if (name.length === 0 || name.length > PROFILE_LIMITS.name) {
    return { ok: false, error: `Name must be 1–${PROFILE_LIMITS.name} characters.` };
  }
  if (!USERNAME_PATTERN.test(username)) {
    return { ok: false, error: "Username must be 3–30 characters: letters, numbers, dots and underscores." };
  }
  if (bio.length > PROFILE_LIMITS.bio) {
    return { ok: false, error: `Bio can be up to ${PROFILE_LIMITS.bio} characters.` };
  }

  try {
    const taken = await db.query.user.findFirst({
      where: and(eq(user.username, username), ne(user.id, userId)),
      columns: { id: true },
    });
    if (taken) return { ok: false, error: "That username is already taken." };

    await db
      .update(user)
      .set({ name, username, bio: bio || null, updatedAt: sql`now()` })
      .where(eq(user.id, userId));
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}
