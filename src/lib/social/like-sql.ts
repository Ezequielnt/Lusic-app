import { sql, type SQLWrapper } from "drizzle-orm";
import { albumLike } from "@/db/schema";

/** SQL: whether the user in `userId` likes the album in `albumId` (the heart next to their rating). */
export function likesAlbumSql(userId: SQLWrapper, albumId: SQLWrapper) {
  return sql<boolean>`exists (select 1 from ${albumLike} where ${albumLike.userId} = ${userId} and ${albumLike.albumId} = ${albumId})`;
}
