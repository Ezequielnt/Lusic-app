"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { album, albumRating, listen } from "@/db/schema";
import { getSession } from "@/lib/session";
import { DIARY_LIMITS } from "@/lib/social/limits";
import { consumeLimit, TOO_FAST } from "@/lib/rate-limit";
import type { ActionResult } from "./ratings";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const notSignedIn: ActionResult = { ok: false, error: "You need to sign in first." };
const invalidInput: ActionResult = { ok: false, error: "Invalid request." };
const failed: ActionResult = { ok: false, error: "Something went wrong. Please try again." };

/** A real calendar day between 1900 and tomorrow (UTC), so every time zone can log "today". */
function isValidDay(day: string) {
  if (!DATE_PATTERN.test(day)) return false;
  const time = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== day) return false;
  return day >= "1900-01-01" && time <= Date.now() + 86_400_000;
}

/** Adds a diary entry: the user listened to the album on `listenedOn` (YYYY-MM-DD). */
export async function logListen(albumId: string, listenedOn: string, note: string): Promise<ActionResult> {
  const session = await getSession();
  const userId = session?.user.id;
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("diary", userId))) return { ok: false, error: TOO_FAST };
  if (typeof albumId !== "string" || !UUID_PATTERN.test(albumId) || typeof note !== "string") return invalidInput;
  if (typeof listenedOn !== "string" || !isValidDay(listenedOn)) {
    return { ok: false, error: "Pick a day that isn't in the future." };
  }
  const text = note.trim();
  if (text.length > DIARY_LIMITS.note) {
    return { ok: false, error: `Notes can be up to ${DIARY_LIMITS.note} characters.` };
  }

  try {
    const exists = await db.query.album.findFirst({ where: eq(album.id, albumId), columns: { id: true } });
    if (!exists) return invalidInput;
    // Keep the rating they had when they logged it, like a diary would.
    const rating = await db.query.albumRating.findFirst({
      where: and(eq(albumRating.userId, userId), eq(albumRating.albumId, albumId)),
      columns: { score: true },
    });
    await db.insert(listen).values({ userId, albumId, listenedOn, note: text || null, score: rating?.score ?? null });
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

/** Removes one of the user's own diary entries. */
export async function deleteListen(listenId: string): Promise<ActionResult> {
  const session = await getSession();
  const userId = session?.user.id;
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("diary", userId))) return { ok: false, error: TOO_FAST };
  if (typeof listenId !== "string" || !UUID_PATTERN.test(listenId)) return invalidInput;

  try {
    await db.delete(listen).where(and(eq(listen.id, listenId), eq(listen.userId, userId)));
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}
