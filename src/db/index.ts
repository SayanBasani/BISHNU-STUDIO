import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
  getDatabaseProviderManager,
  MaintenanceModeError,
  type ActiveDatabaseProvider,
} from "../lib/db-provider";
import * as schema from "./schema";

const manager = getDatabaseProviderManager();

const MAINTENANCE_BLOCKED_METHODS = new Set<PropertyKey>([
  "insert",
  "update",
  "delete",
  "transaction",
  "execute",
  "run",
  "batch",
]);

// Dynamic proxy delegating all PostgreSQL queries to the active provider
// (Neon Serverless in production, Local PostgreSQL in dev/test)
const dbProxy = new Proxy({} as any, {
  get(_target, prop, receiver) {
    const activeDb = manager.getActiveDb();
    const value = Reflect.get(activeDb, prop, receiver);
    if (typeof value === "function") {
      return function (...args: any[]) {
        if (MAINTENANCE_BLOCKED_METHODS.has(prop)) {
          manager.assertWritableDatabase();
        }
        return value.apply(activeDb, args);
      };
    }
    if (
      MAINTENANCE_BLOCKED_METHODS.has(prop) &&
      manager.getOperatingMode() === "maintenance"
    ) {
      return function () {
        manager.assertWritableDatabase();
      };
    }
    return value;
  },
});

export const db = dbProxy as NodePgDatabase<typeof schema>;
export { schema, MaintenanceModeError };

// Unified PostgreSQL architecture: always true
export const isPostgres = true;

export function getIsPostgres(): boolean {
  return true;
}

export function getActiveDatabaseEngine(): ActiveDatabaseProvider {
  return manager.getControlPlaneState().activeProvider;
}

/**
 * Health check & readiness function for the active PostgreSQL database.
 * Confirms connectivity with a lightweight ping query without exposing credentials.
 */
export async function checkDatabaseReadiness(): Promise<{
  ok: boolean;
  provider: ActiveDatabaseProvider;
  latencyMs: number;
  error?: string;
}> {
  const active = manager.getControlPlaneState().activeProvider;
  const health =
    active === "neon-postgres"
      ? await manager.checkPrimaryHealth(true)
      : await manager.checkFallbackHealth(true);

  return {
    ok: health.status === "healthy",
    provider: active,
    latencyMs: health.latencyMs,
    error: health.error,
  };
}
