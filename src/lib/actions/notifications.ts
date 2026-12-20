"use server";

import { eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { user } from "@/db/schema";
import { getSession } from "@/lib/session";

/** Marks every notification up to now as read. */
export async function markNotificationsSeen(): Promise<void> {
  const session = await getSession();
  if (!session) return;
  try {
    await db.update(user).set({ notificationsSeenAt: sql`now()` }).where(eq(user.id, session.user.id));
  } catch {
    return; // not worth an error message: they stay unread until the next visit
  }
  refresh();
}
