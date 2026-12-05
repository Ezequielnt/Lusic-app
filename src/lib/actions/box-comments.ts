"use server";

import { and, eq, gt, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { box, boxComment } from "@/db/schema";
import { getSession } from "@/lib/session";
import { isBoxId } from "@/lib/social/boxes";
import { BOX_LIMITS } from "@/lib/social/limits";
import type { ActionResult } from "./ratings";

const notSignedIn: ActionResult = { ok: false, error: "You need to sign in first." };
const invalidInput: ActionResult = { ok: false, error: "Invalid request." };
const failed: ActionResult = { ok: false, error: "Something went wrong. Please try again." };

// Simple flood guard: at most this many comments per user per minute.
const COMMENTS_PER_MINUTE = 5;

export async function addBoxComment(boxId: string, body: string): Promise<ActionResult> {
  const session = await getSession();
  const userId = session?.user.id;
  if (!userId) return notSignedIn;
  if (typeof boxId !== "string" || !isBoxId(boxId) || typeof body !== "string") return invalidInput;

  const text = body.trim();
  if (!text) return { ok: false, error: "Write something first." };
  if (text.length > BOX_LIMITS.comment) {
    return { ok: false, error: `Comments can be up to ${BOX_LIMITS.comment} characters.` };
  }

  try {
    const [recent] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(boxComment)
      .where(and(eq(boxComment.userId, userId), gt(boxComment.createdAt, sql`now() - interval '1 minute'`)));
    if ((recent?.count ?? 0) >= COMMENTS_PER_MINUTE) {
      return { ok: false, error: "You're commenting too fast. Try again in a minute." };
    }
    const exists = await db.query.box.findFirst({ where: eq(box.id, boxId), columns: { id: true } });
    if (!exists) return { ok: false, error: "That box doesn't exist anymore." };
    await db.insert(boxComment).values({ boxId, userId, body: text });
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}

/** Deletes a comment. Allowed for its author and for the owner of the box. */
export async function deleteBoxComment(commentId: string): Promise<ActionResult> {
  const session = await getSession();
  const userId = session?.user.id;
  if (!userId) return notSignedIn;
  if (typeof commentId !== "string" || !isBoxId(commentId)) return invalidInput;

  try {
    const [row] = await db
      .select({ authorId: boxComment.userId, ownerId: box.userId })
      .from(boxComment)
      .innerJoin(box, eq(box.id, boxComment.boxId))
      .where(eq(boxComment.id, commentId));
    if (!row) return { ok: true }; // already gone
    if (row.authorId !== userId && row.ownerId !== userId) return invalidInput;
    await db.delete(boxComment).where(eq(boxComment.id, commentId));
  } catch {
    return failed;
  }
  refresh();
  return { ok: true };
}
