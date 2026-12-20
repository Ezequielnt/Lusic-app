import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

// Reuse a single pool across hot reloads in development.
const globalForDb = globalThis as unknown as { pgPool?: Pool };
// Supabase's CA certificate (PEM), to encrypt and verify the connection in production.
// Vercel env values may store line breaks as "\n".
const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n");

const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString,
    // Serverless instances share Supabase's pooler: keep few connections each and
    // let idle ones go quickly.
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    idleTimeoutMillis: 10_000,
    ssl: ca ? { ca } : undefined,
  });
if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pool;
}
// On Vercel, closes idle connections before a suspended instance would keep them
// open forever (and fill Supabase's pooler). Does nothing anywhere else.
attachDatabasePool(pool);

export const db = drizzle({ client: pool, schema });
export { schema };
