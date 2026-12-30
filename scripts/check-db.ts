import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());

import { Pool as PgPool } from "pg";
import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless";
import { getDatabaseProviderManager, isLocalPostgresUrl, isPostgresUrl } from "../src/lib/db-provider";

if (typeof globalThis.WebSocket !== "undefined") {
  neonConfig.webSocketConstructor = globalThis.WebSocket;
}

function maskUrl(url?: string): string {
  if (!url) return "[NOT CONFIGURED]";
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.username}:****@${parsed.host}${parsed.pathname}`;
  } catch {
    return "[MALFORMED_URL]";
  }
}

async function checkDatabase() {
  console.log("===============================================================================");
  console.log("       BISHNU STUDIO — POSTGRESQL CONNECTIVITY & HEALTH CHECK                  ");
  console.log("===============================================================================");

  const manager = getDatabaseProviderManager();
  const state = manager.getControlPlaneState();
  const dbUrl =
    state.activeProvider === "neon-postgres"
      ? manager.resolveNeonUrl()
      : manager.resolveLocalPostgresUrl();
  const directUrl = process.env.DIRECT_URL;

  console.log(`Operating Mode          : ${state.mode}`);
  console.log(`Active Provider         : ${state.activeProvider}`);
  console.log(`Active URL Configured   : ${Boolean(dbUrl)} [${maskUrl(dbUrl)}]`);
  console.log(`DIRECT_URL Configured   : ${Boolean(directUrl)} [${maskUrl(directUrl)}]`);
  console.log("-------------------------------------------------------------------------------");

  if (!isPostgresUrl(dbUrl)) {
    console.error("[✕] ERROR: Valid PostgreSQL connection URL is missing.");
    console.error("    Configure DATABASE_URL in .env.local (e.g. postgresql://... ).");
    process.exit(1);
  }

  const isLocal = isLocalPostgresUrl(dbUrl);
  const label = isLocal ? "Local PostgreSQL (Docker/localhost)" : "Neon Serverless PostgreSQL";
  console.log(`Initiating bounded ping test against ${label} (Timeout: 5000ms)...`);
  const startTime = Date.now();

  try {
    const pool = isLocal
      ? new PgPool({ connectionString: dbUrl!, connectionTimeoutMillis: 5000 })
      : new NeonPool({ connectionString: dbUrl! });

    try {
      const queryable = pool as PgPool;
      await Promise.race([
        queryable.query("SELECT 1 as ping"),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Connection timed out after 5000ms.")), 5000)
        ),
      ]);
      const latencyMs = Date.now() - startTime;
      console.log(`[✓] SUCCESS: Connected to ${label}! Ping latency: ${latencyMs} ms`);

      const tables = await queryable.query(
        "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"
      );

      console.log(`[i] Schema Status: ${tables.rows.length} tables present in 'public' schema.`);
      if (tables.rows.length === 0) {
        console.log("    Notice: Database is currently EMPTY. Run 'npm run db:migrate' to create schema.");
      } else {
        console.log(`    Tables: ${tables.rows.map((t: any) => t.table_name).join(", ")}`);
      }
    } finally {
      await pool.end().catch(() => {});
    }

    console.log("===============================================================================");
    console.log("Database connectivity check PASSED.");
    process.exit(0);
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    console.error(`[✕] FAILED: Could not connect to ${label} (${latencyMs} ms).`);
    console.error(`    Reason: ${err?.message || "Unknown error"}`);
    console.log("===============================================================================");
    process.exit(1);
  }
}

checkDatabase().catch((err) => {
  console.error("Unexpected error during database check:", err?.message || err);
  process.exit(1);
});
