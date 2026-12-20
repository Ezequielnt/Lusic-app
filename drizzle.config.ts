import { readFileSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// `npm run db:migrate:prod` sets MIGRATE_TARGET=production: it reads
// .env.production.local (never committed) and migrates the Supabase database
// through DATABASE_URL_MIGRATIONS (the session pooler, port 5432).
const production = process.env.MIGRATE_TARGET === "production";

// drizzle-kit does not read env files on its own
try {
  process.loadEnvFile(production ? ".env.production.local" : ".env");
} catch {
  // no env file: fall back to the environment / defaults
}

function productionCredentials() {
  const url = process.env.DATABASE_URL_MIGRATIONS;
  if (!url) throw new Error("DATABASE_URL_MIGRATIONS is not set in .env.production.local.");
  // Supabase's CA certificate, so the connection is encrypted and verified.
  const caFile = process.env.DATABASE_CA_CERT_FILE;
  if (!caFile) throw new Error("DATABASE_CA_CERT_FILE is not set in .env.production.local.");
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 5432),
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.slice(1) || "postgres",
    ssl: { ca: readFileSync(caFile, "utf8") },
  };
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: production
    ? productionCredentials()
    : { url: process.env.DATABASE_URL ?? "postgres://lusic:lusic@localhost:5432/lusic" },
  strict: true,
  verbose: true,
});
