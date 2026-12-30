import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import path from "path";
import { Pool as PgPool } from "pg";
import { drizzle as drizzleNodePg } from "drizzle-orm/node-postgres";
import { migrate as migrateNodePg } from "drizzle-orm/node-postgres/migrator";
import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import { getDatabaseProviderManager, isLocalPostgresUrl, isPostgresUrl } from "../lib/db-provider";

if (typeof globalThis.WebSocket !== "undefined") {
  neonConfig.webSocketConstructor = globalThis.WebSocket;
}

async function runMigrations() {
  if (
    process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_RUN_PREVIEW_MIGRATIONS !== "true"
  ) {
    console.log(
      "[Database Migration] Skipping automatic migration on Vercel Preview deployment (set VERCEL_RUN_PREVIEW_MIGRATIONS=true to opt in with an isolated Neon branch)."
    );
    return;
  }

  const manager = getDatabaseProviderManager();
  const state = manager.getControlPlaneState();
  const migrationsFolder = path.resolve(process.cwd(), "src/db/migrations-pg");

  const useNeon = state.activeProvider === "neon-postgres" || process.env.NODE_ENV === "production";
  const targetUrl = useNeon
    ? process.env.DIRECT_URL || manager.resolveNeonUrl()
    : manager.resolveLocalPostgresUrl();

  if (!isPostgresUrl(targetUrl)) {
    console.error("[Database Migration] Missing valid PostgreSQL connection string.");
    process.exit(1);
  }

  const isLocal = isLocalPostgresUrl(targetUrl);
  console.log(
    `[Database Migration] Applying PostgreSQL migrations from ${migrationsFolder} (Target: ${
      isLocal ? "Local PostgreSQL" : "Neon PostgreSQL"
    })...`
  );

  try {
    if (isLocal) {
      const pool = new PgPool({ connectionString: targetUrl });
      try {
        const db = drizzleNodePg(pool);
        await migrateNodePg(db, { migrationsFolder });
      } finally {
        await pool.end();
      }
    } else {
      const pool = new NeonPool({ connectionString: targetUrl });
      try {
        const db = drizzleNeon(pool);
        await migrateNeon(db, { migrationsFolder });
      } finally {
        await pool.end();
      }
    }
    console.log("[Database Migration] PostgreSQL migrations verified and applied successfully.");
  } catch (error: any) {
    console.error("[Database Migration] Migration failed:", error?.message || error);
    process.exit(1);
  }
}

runMigrations();
