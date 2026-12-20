"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { topTrack, track } from "@/db/schema";
import { TOP_TRACKS_SIZE } from "@/lib/music/tracks";
import { getSession } from "@/lib/session";
import type { ActionResult } from "./ratings";
import { consumeLimit, TOO_FAST } from "@/lib/rate-limit";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const notSignedIn: ActionResult = { ok: false, error: "You need to sign in first." };
const invalidInput: ActionResult = { ok: false, error: "Invalid request." };
const failed: ActionResult = { ok: false, error: "Something went wrong. Please try again." };

type Change = { add: string } | { remove: string } | { move: string; by: -1 | 1 };

/**
 * Applies one change to the user's top 3 songs of the track's album and stores the
 * result as positions 1..n, rewriting the album's list so positions stay gapless.
 */
async function updateTopTracks(change: Change): Promise<ActionResult> {
  const session = await getSession();
  const userId = session?.user.id;
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("favorites", userId))) return { ok: false, error: TOO_FAST };

  const trackId = "add" in change ? change.add : "remove" in change ? change.remove : change.move;
  if (typeof trackId !== "string" || !UUID_PATTERN.test(trackId)) return invalidInput;
  if ("by" in change && change.by !== -1 && change.by !== 1) return invalidInput;

  try {
    const result = await db.transaction(async (tx) => {
      const song = await tx.query.track.findFirst({ where: eq(track.id, trackId), columns: { albumId: true } });
      if (!song) return invalidInput;
      const albumId = song.albumId;

      const current = await tx
        .select({ trackId: topTrack.trackId })
        .from(topTrack)
        .where(and(eq(topTrack.userId, userId), eq(topTrack.albumId, albumId)))
        .orderBy(topTrack.position)
        .for("update");
      const ids = current.map((row) => row.trackId);
      const index = ids.indexOf(trackId);

      if ("add" in change) {
        if (index !== -1) return null; // already there
        if (ids.length >= TOP_TRACKS_SIZE) {
          return { ok: false, error: "Your top 3 is full. Remove a song first." } as const;
        }
        ids.push(trackId);
      } else if ("remove" in change) {
        if (index === -1) return null;
        ids.splice(index, 1);
      } else {
        const target = index + change.by;
        if (index === -1 || target < 0 || target >= ids.length) return null;
        [ids[index], ids[target]] = [ids[target], ids[index]];
      }

      await tx.delete(topTrack).where(and(eq(topTrack.userId, userId), eq(topTrack.albumId, albumId)));
      if (ids.length > 0) {
        await tx.insert(topTrack).values(ids.map((id, i) => ({ userId, albumId, trackId: id, position: i + 1 })));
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

export async function addTopTrack(trackId: string) {
  return updateTopTracks({ add: trackId });
}

export async function removeTopTrack(trackId: string) {
  return updateTopTracks({ remove: trackId });
}

/** Moves a song one place up (-1) or down (1). */
export async function moveTopTrack(trackId: string, by: -1 | 1) {
  return updateTopTracks({ move: trackId, by });
}
