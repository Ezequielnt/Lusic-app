import { defineConfig } from "drizzle-kit";

// drizzle-kit does not read .env on its own
try {
  process.loadEnvFile();
} catch {
  // no .env file: fall back to the environment / defaults
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://lusic:lusic@localhost:5432/lusic",
  },
  strict: true,
  verbose: true,
});
