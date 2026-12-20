"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { album, favoriteAlbum } from "@/db/schema";
import { BIG3_SIZE } from "@/lib/social/favorites";
import { getSession } from "@/lib/session";
import type { ActionResult } from "./ratings";
import { consumeLimit, TOO_FAST } from "@/lib/rate-limit";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const notSignedIn: ActionResult = { ok: false, error: "You need to sign in first." };
const invalidInput: ActionResult = { ok: false, error: "Invalid request." };
const failed: ActionResult = { ok: false, error: "Something went wrong. Please try again." };

type Change =
  | { add: string }
  | { remove: string }
  | { move: string; by: -1 | 1 }
  | { replace: string; with: string };

/**
 * Applies one change to the user's Big 3 and stores the result as positions 1..n.
 * Rewriting the whole list keeps positions gapless and avoids clashes while reordering.
 */
async function updateBig3(change: Change): Promise<ActionResult> {
  const session = await getSession();
  const userId = session?.user.id;
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("favorites", userId))) return { ok: false, error: TOO_FAST };

  const albumId =
    "add" in change ? change.add : "remove" in change ? change.remove : "move" in change ? change.move : change.replace;
  if (typeof albumId !== "string" || !UUID_PATTERN.test(albumId)) return invalidInput;
  if ("replace" in change && (typeof change.with !== "string" || !UUID_PATTERN.test(change.with))) return invalidInput;
  if ("by" in change && change.by !== -1 && change.by !== 1) return invalidInput;

  try {
    const result = await db.transaction(async (tx) => {
      const current = await tx
        .select({ albumId: favoriteAlbum.albumId })
        .from(favoriteAlbum)
        .where(eq(favoriteAlbum.userId, userId))
        .orderBy(favoriteAlbum.position)
        .for("update");
      const ids = current.map((row) => row.albumId);
      const index = ids.indexOf(albumId);

      if ("add" in change) {
        if (index !== -1) return null; // already there
        if (ids.length >= BIG3_SIZE) {
          return { ok: false, error: "Your Big 3 is full. Remove an album first." } as const;
        }
        const exists = await tx.query.album.findFirst({ where: eq(album.id, albumId), columns: { id: true } });
        if (!exists) return invalidInput;
        ids.push(albumId);
      } else if ("remove" in change) {
        if (index === -1) return null;
        ids.splice(index, 1);
      } else if ("replace" in change) {
        // The new album takes the replaced album's place.
        if (index === -1) return { ok: false, error: "That album is no longer in your Big 3." } as const;
        if (ids.includes(change.with)) return null; // already there
        const exists = await tx.query.album.findFirst({ where: eq(album.id, change.with), columns: { id: true } });
        if (!exists) return invalidInput;
        ids[index] = change.with;
      } else {
        const target = index + change.by;
        if (index === -1 || target < 0 || target >= ids.length) return null;
        [ids[index], ids[target]] = [ids[target], ids[index]];
      }

      await tx.delete(favoriteAlbum).where(eq(favoriteAlbum.userId, userId));
      if (ids.length > 0) {
        await tx.insert(favoriteAlbum).values(ids.map((id, i) => ({ userId, albumId: id, position: i + 1 })));
      }
      return null;
    });
    if (result) return result;
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

export async function addToBig3(albumId: string) {
  return updateBig3({ add: albumId });
}

export async function removeFromBig3(albumId: string) {
  return updateBig3({ remove: albumId });
}

/** Puts `albumId` in the place of `replacedId`, which leaves the Big 3. */
export async function replaceInBig3(replacedId: string, albumId: string) {
  return updateBig3({ replace: replacedId, with: albumId });
}

/** Moves an album one place left (-1) or right (1). */
export async function moveInBig3(albumId: string, by: -1 | 1) {
  return updateBig3({ move: albumId, by });
}
