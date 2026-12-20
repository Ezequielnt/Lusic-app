"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { box, boxAlbum } from "@/db/schema";
import { getAlbum, isMbid, searchAlbums, type AlbumSummary } from "@/lib/music/catalog";
import { getSession } from "@/lib/session";
import { isBoxId } from "@/lib/social/boxes";
import { BOX_LIMITS } from "@/lib/social/limits";
import type { ActionResult } from "./ratings";
import { consumeLimit, TOO_FAST } from "@/lib/rate-limit";

type BoxInput = { title: string; description: string; ranked: boolean };

const notSignedIn = { ok: false, error: "You need to sign in first." } as const;
const invalidInput = { ok: false, error: "Invalid request." } as const;
const failed = { ok: false, error: "Something went wrong. Please try again." } as const;
const notFound = { ok: false, error: "That box doesn't exist anymore." } as const;

async function requireUserId() {
  const session = await getSession();
  return session?.user.id ?? null;
}

function parseInput(input: BoxInput): { ok: true; value: { title: string; description: string | null; ranked: boolean } } | { ok: false; error: string } {
  if (!input || typeof input.title !== "string" || typeof input.description !== "string" || typeof input.ranked !== "boolean") {
    return invalidInput;
  }
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title) return { ok: false, error: "Give your box a title." };
  if (title.length > BOX_LIMITS.title) return { ok: false, error: `Titles can be up to ${BOX_LIMITS.title} characters.` };
  if (description.length > BOX_LIMITS.description) {
    return { ok: false, error: `Descriptions can be up to ${BOX_LIMITS.description} characters.` };
  }
  return { ok: true, value: { title, description: description || null, ranked: input.ranked } };
}

/** Loads a box only if it belongs to the user. */
async function ownBox(userId: string, boxId: unknown) {
  if (typeof boxId !== "string" || !isBoxId(boxId)) return null;
  return db.query.box.findFirst({ where: and(eq(box.id, boxId), eq(box.userId, userId)), columns: { id: true } });
}

/** Creates a box, optionally starting with one album (by its MusicBrainz ID). */
export async function createBox(
  input: BoxInput,
  firstAlbumMbid?: string,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("boxCreate", userId))) return { ok: false, error: TOO_FAST };
  const parsed = parseInput(input);
  if (!parsed.ok) return parsed;
  if (firstAlbumMbid !== undefined && (typeof firstAlbumMbid !== "string" || !isMbid(firstAlbumMbid))) return invalidInput;

  try {
    const first = firstAlbumMbid ? await getAlbum(firstAlbumMbid) : null;
    const id = await db.transaction(async (tx) => {
      const [created] = await tx.insert(box).values({ userId, ...parsed.value }).returning({ id: box.id });
      if (first) await tx.insert(boxAlbum).values({ boxId: created.id, albumId: first.id, position: 1 });
      return created.id;
    });
    return { ok: true, id };
  } catch {
    return failed;
  }
}

export async function updateBox(boxId: string, input: BoxInput): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("boxEdit", userId))) return { ok: false, error: TOO_FAST };
  const parsed = parseInput(input);
  if (!parsed.ok) return parsed;
  if (!(await ownBox(userId, boxId))) return notFound;

  try {
    await db.update(box).set(parsed.value).where(eq(box.id, boxId));
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

export async function deleteBox(boxId: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("boxEdit", userId))) return { ok: false, error: TOO_FAST };
  if (!(await ownBox(userId, boxId))) return notFound;

  try {
    await db.delete(box).where(eq(box.id, boxId));
  } catch {
    return failed;
  }
  return { ok: true };
}

/** Rewrites a box's album order as positions 1..n and bumps its updatedAt. */
async function saveOrder(boxId: string, albumIds: string[]) {
  await db.transaction(async (tx) => {
    await tx.delete(boxAlbum).where(eq(boxAlbum.boxId, boxId));
    if (albumIds.length > 0) {
      await tx.insert(boxAlbum).values(albumIds.map((albumId, i) => ({ boxId, albumId, position: i + 1 })));
    }
    await tx.update(box).set({ updatedAt: sql`now()` }).where(eq(box.id, boxId));
  });
}

async function currentOrder(boxId: string) {
  const rows = await db
    .select({ albumId: boxAlbum.albumId })
    .from(boxAlbum)
    .where(eq(boxAlbum.boxId, boxId))
    .orderBy(boxAlbum.position);
  return rows.map((row) => row.albumId);
}

/**
 * Adds an album (by MusicBrainz ID, caching it first) to the end of a box,
 * or removes it when `include` is false.
 */
export async function setAlbumInBox(boxId: string, albumMbid: string, include: boolean): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("boxEdit", userId))) return { ok: false, error: TOO_FAST };
  if (typeof albumMbid !== "string" || !isMbid(albumMbid) || typeof include !== "boolean") return invalidInput;
  if (!(await ownBox(userId, boxId))) return notFound;

  try {
    const target = await getAlbum(albumMbid);
    if (!target) return invalidInput;
    const order = await currentOrder(boxId);
    const has = order.includes(target.id);
    if (include === has) return { ok: true };
    if (include && order.length >= BOX_LIMITS.albums) {
      return { ok: false, error: `A box can hold up to ${BOX_LIMITS.albums} albums.` };
    }
    await saveOrder(boxId, include ? [...order, target.id] : order.filter((id) => id !== target.id));
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

/** Moves an album one place up (-1) or down (1) in a box. */
export async function moveAlbumInBox(boxId: string, albumId: string, by: -1 | 1): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) return notSignedIn;
  if (!(await consumeLimit("boxEdit", userId))) return { ok: false, error: TOO_FAST };
  if (typeof albumId !== "string" || (by !== -1 && by !== 1)) return invalidInput;
  if (!(await ownBox(userId, boxId))) return notFound;

  try {
    const order = await currentOrder(boxId);
    const index = order.indexOf(albumId);
    const target = index + by;
    if (index === -1 || target < 0 || target >= order.length) return { ok: true };
    [order[index], order[target]] = [order[target], order[index]];
    await saveOrder(boxId, order);
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

/** Album search for the box editor. */
export async function searchAlbumsForBox(query: string): Promise<AlbumSummary[]> {
  const userId = await requireUserId();
  if (!userId || typeof query !== "string") return [];
  const q = query.trim();
  if (q.length < 2 || q.length > 100) return [];
  // Each new query goes to MusicBrainz, which allows about one request per second.
  if (!(await consumeLimit("musicSearch", userId))) return [];
  try {
    return (await searchAlbums(q)).slice(0, 8);
  } catch {
    return [];
  }
}
