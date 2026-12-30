import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());
import { defineConfig } from "drizzle-kit";

function isLocalPgUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.startsWith("postgres://") || url.startsWith("postgresql://")
  ) && (url.includes("localhost") || url.includes("127.0.0.1"));
}

const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
const allowRemote = process.env.DRIZZLE_ALLOW_REMOTE === "true";

// Safety guard: locally default to local PostgreSQL when DATABASE_URL is local,
// preventing accidental schema pushes against remote Neon unless DRIZZLE_ALLOW_REMOTE=true.
const migrationUrl =
  isProduction || allowRemote
    ? process.env.DIRECT_URL || process.env.DATABASE_URL || ""
    : isLocalPgUrl(process.env.DATABASE_URL)
    ? process.env.DATABASE_URL!
    : process.env.LOCAL_DIRECT_URL || process.env.DIRECT_URL || process.env.DATABASE_URL || "";

export default defineConfig({
  schema: "./src/db/schema.pg.ts",
  out: "./src/db/migrations-pg",
  dialect: "postgresql",
  dbCredentials: {
    url: migrationUrl,
  },
});
