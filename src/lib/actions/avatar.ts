"use server";

import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { user } from "@/db/schema";
import { AVATAR_FOLDER, AVATAR_MAX_BYTES, avatarPublicId } from "@/lib/avatar";
import { deleteImage, getImage, isCloudinaryConfigured, signedUpload } from "@/lib/cloudinary";
import { getSession } from "@/lib/session";
import type { ActionResult } from "./ratings";

const notSignedIn = { ok: false as const, error: "You need to sign in first." };
const failed = { ok: false as const, error: "Something went wrong. Please try again." };

async function requireUserId() {
  const session = await getSession();
  return session?.user.id ?? null;
}

/** A user's uploads are named <user id>_<random>, so ownership can be checked from the id. */
function ownsPublicId(userId: string, publicId: string) {
  const prefix = `${AVATAR_FOLDER}/${userId}_`;
  return publicId.startsWith(prefix) && /^[0-9a-f]{16}$/.test(publicId.slice(prefix.length));
}

export type AvatarUpload = { ok: true; url: string; fields: Record<string, string> } | { ok: false; error: string };

/**
 * Signs a one-off upload for the browser. Cloudinary crops it to a 512px square
 * around the face on arrival, so the original is never stored.
 */
export async function createAvatarUpload(): Promise<AvatarUpload> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!isCloudinaryConfigured()) return { ok: false, error: "Profile photos aren't available right now." };

  const { url, fields } = signedUpload({
    folder: AVATAR_FOLDER,
    public_id: `${userId}_${randomBytes(8).toString("hex")}`,
    allowed_formats: "jpg,png,webp",
    transformation: "c_fill,g_face,w_512,h_512/q_auto:good",
    overwrite: "false",
  });
  return { ok: true, url, fields };
}

/** Sets an uploaded photo (by its public id) as the user's avatar, replacing the old one. */
export async function saveAvatar(publicId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (typeof publicId !== "string" || !ownsPublicId(userId, publicId)) return { ok: false, error: "Invalid request." };

  try {
    const image = await getImage(publicId);
    if (!image) return { ok: false, error: "The upload didn't go through. Please try again." };
    if (image.bytes > AVATAR_MAX_BYTES || !["jpg", "png", "webp"].includes(image.format)) {
      await deleteImage(publicId);
      return { ok: false, error: "That image can't be used. Try a JPG, PNG or WebP under 5 MB." };
    }

    const [previous] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId));
    await db.update(user).set({ image: image.secureUrl, updatedAt: sql`now()` }).where(eq(user.id, userId));

    const oldId = avatarPublicId(previous?.image);
    if (oldId && oldId !== publicId) await deleteImage(oldId).catch(() => {});
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

/** Removes the user's photo; they go back to their initials. */
export async function removeAvatar(): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;

  try {
    const [current] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId));
    await db.update(user).set({ image: null, updatedAt: sql`now()` }).where(eq(user.id, userId));
    const publicId = avatarPublicId(current?.image);
    if (publicId) await deleteImage(publicId).catch(() => {});
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}
