import "server-only";
import { randomUUID } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimit } from "@/db/schema";

type Rule = { max: number; windowSeconds: number };

/**
 * Per-user limits for Server Actions. Server Actions are public endpoints, so these
 * keep a single account from flooding the database or the MusicBrainz queue.
 * Windows must stay at or below the longest Better Auth window (see auth.ts),
 * because Better Auth prunes rows older than that.
 */
export const ACTION_LIMITS = {
  rate: { max: 120, windowSeconds: 60 },
  review: { max: 10, windowSeconds: 60 },
  like: { max: 60, windowSeconds: 60 },
  follow: { max: 30, windowSeconds: 60 },
  profile: { max: 10, windowSeconds: 60 },
  favorites: { max: 60, windowSeconds: 60 },
  boxCreate: { max: 10, windowSeconds: 3600 },
  boxEdit: { max: 120, windowSeconds: 60 },
  comment: { max: 5, windowSeconds: 60 },
  musicSearch: { max: 30, windowSeconds: 60 },
  deleteAccount: { max: 5, windowSeconds: 900 },
  diary: { max: 30, windowSeconds: 60 },
} as const satisfies Record<string, Rule>;

export type ActionLimit = keyof typeof ACTION_LIMITS;

export const TOO_FAST = "You're going too fast. Please wait a moment and try again.";

/**
 * Counts one call of `action` by `userId` in a fixed window and returns whether it is
 * allowed. One atomic upsert, so concurrent requests can't slip past the limit.
 * Fails open: if the database errors here, the action itself will fail anyway.
 */
export async function consumeLimit(action: ActionLimit, userId: string): Promise<boolean> {
  const { max, windowSeconds } = ACTION_LIMITS[action];
  const now = Date.now();
  const windowStart = now - windowSeconds * 1000;
  const fresh = sql`${rateLimit.lastRequest} <= ${windowStart}`;
  try {
    const [row] = await db
      .insert(rateLimit)
      .values({ id: randomUUID(), key: `action:${action}:${userId}`, count: 1, lastRequest: now })
      .onConflictDoUpdate({
        target: rateLimit.key,
        set: {
          count: sql`case when ${fresh} then 1 else ${rateLimit.count} + 1 end`,
          lastRequest: sql`case when ${fresh} then ${now} else ${rateLimit.lastRequest} end`,
        },
      })
      .returning({ count: rateLimit.count });
    // Occasionally clear out rows whose window is long over.
    if (Math.random() < 0.01) {
      void db
        .delete(rateLimit)
        .where(lt(rateLimit.lastRequest, now - 24 * 3600 * 1000))
        .catch(() => {});
    }
    return (row?.count ?? 0) <= max;
  } catch {
    return true;
  }
}
