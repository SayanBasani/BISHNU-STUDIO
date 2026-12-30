/**
 * Bishnu Studio - Central PostgreSQL Provider Manager
 *
 * Unified PostgreSQL Architecture (DATABASE.md):
 * - Production: Neon Serverless PostgreSQL (@neondatabase/serverless Pool)
 * - Local Development & Tests: Local PostgreSQL (node-postgres pg Pool on localhost:5432)
 * - Safety Mode: Read-Only Maintenance Mode (blocks mutations safely)
 *
 * SQLite / LibSQL runtime and emergency_fallback outbox replay have been retired
 * so production, staging, local development, and automated tests share 100%
 * PostgreSQL dialect and transactional parity.
 */

import fs from "fs";
import path from "path";
import { Pool as PgPool } from "pg";
import { drizzle as drizzleNodePg } from "drizzle-orm/node-postgres";
import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import * as pgSchema from "../db/schema.pg";
import { redactErrorForLog } from "./log-sanitizer";

export type DatabaseOperatingMode =
  | "neon_primary"
  | "local_development"
  | "maintenance";

export type ActiveDatabaseProvider = "neon-postgres" | "local-postgres";

export interface DatabaseControlPlaneState {
  mode: DatabaseOperatingMode;
  activeProvider: ActiveDatabaseProvider;
  authoritativeDatabase: string;
  writesEnabled: boolean;
  fencingToken: number;
  lastSwitchedAt: number | null;
  lastSwitchedBy: string | null;
  switchReason: string | null;
  lastSyncAt: number | null;
  lastSyncStatus: "completed" | "failed" | "partial" | null;
  version: number;
}

export interface HostingSafetyAssessment {
  isVercel: boolean;
  isProduction: boolean;
  fallbackConfigured: boolean;
  fallbackUrlType: "local_postgres" | "remote_postgres" | "none";
  isFallbackPersistentAndSafe: boolean;
  controlPlaneScope: "env_pinned" | "local_file";
  isControlPlaneSharedAcrossInstances: boolean;
  warning?: string;
}

export interface ProviderHealthReport {
  status: "healthy" | "unhealthy" | "not_configured";
  latencyMs: number;
  checkedAt: number;
  error?: string;
}

export class MaintenanceModeError extends Error {
  statusCode: number;
  constructor(
    message: string = "Database is currently in Maintenance / Read-Only mode. Mutations are blocked for data safety."
  ) {
    super(message);
    this.name = "MaintenanceModeError";
    this.statusCode = 503;
  }
}

export function isPostgresUrl(url?: string | null): boolean {
  if (!url) return false;
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

export function isLocalPostgresUrl(url?: string | null): boolean {
  if (!isPostgresUrl(url)) return false;
  try {
    const parsed = new URL(url!);
    const host = parsed.hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "postgres";
  } catch {
    return false;
  }
}

// Configure Neon serverless WebSocket if available globally (Node 22+ & Edge runtimes)
if (typeof globalThis.WebSocket !== "undefined") {
  neonConfig.webSocketConstructor = globalThis.WebSocket;
}

// In-memory singletons and cache
let cachedControlPlane: DatabaseControlPlaneState | null = null;
let lastControlPlaneReadAt = 0;
const CONTROL_PLANE_CACHE_TTL_MS = 2000;

let neonDrizzleInstance: ReturnType<typeof drizzleNeon<typeof pgSchema>> | null = null;
let neonPoolInstance: NeonPool | null = null;
let neonPoolUrl: string | null = null;

let localPgDrizzleInstance: ReturnType<typeof drizzleNodePg<typeof pgSchema>> | null = null;
let localPgPoolInstance: PgPool | null = null;
let localPgPoolUrl: string | null = null;

let primaryHealthCache: { report: ProviderHealthReport; expiresAt: number } | null = null;
let localHealthCache: { report: ProviderHealthReport; expiresAt: number } | null = null;
const HEALTH_CACHE_TTL_MS = 30000;

const STATE_FILE_PATH = path.resolve(process.cwd(), "data/db-control-plane.json");

export class DatabaseProviderManager {
  private static instance: DatabaseProviderManager;

  private constructor() {}

  public static getInstance(): DatabaseProviderManager {
    if (!DatabaseProviderManager.instance) {
      DatabaseProviderManager.instance = new DatabaseProviderManager();
    }
    return DatabaseProviderManager.instance;
  }

  public resolveNeonUrl(): string | undefined {
    const candidates = [
      process.env.NEON_DATABASE_URL,
      isPostgresUrl(process.env.DATABASE_URL) && !isLocalPostgresUrl(process.env.DATABASE_URL)
        ? process.env.DATABASE_URL
        : undefined,
      process.env.TARGET_DATABASE_URL,
      isPostgresUrl(process.env.DIRECT_URL) && !isLocalPostgresUrl(process.env.DIRECT_URL)
        ? process.env.DIRECT_URL
        : undefined,
    ];
    return candidates.find((u) => isPostgresUrl(u));
  }

  public resolveLocalPostgresUrl(): string | undefined {
    const candidates = [
      process.env.LOCAL_DATABASE_URL,
      isLocalPostgresUrl(process.env.DATABASE_URL) ? process.env.DATABASE_URL : undefined,
      isPostgresUrl(process.env.DATABASE_URL) ? process.env.DATABASE_URL : undefined,
    ];
    return candidates.find((u) => isPostgresUrl(u));
  }

  /**
   * Assess hosting platform and database configuration safety.
   */
  public getHostingSafetyAssessment(): HostingSafetyAssessment {
    const isVercel = !!(process.env.VERCEL || process.env.VERCEL_ENV);
    const isProduction = process.env.NODE_ENV === "production";
    const localUrl = this.resolveLocalPostgresUrl();
    const neonUrl = this.resolveNeonUrl();

    const fallbackUrlType: "local_postgres" | "remote_postgres" | "none" = localUrl
      ? isLocalPostgresUrl(localUrl)
        ? "local_postgres"
        : "remote_postgres"
      : "none";

    const fallbackConfigured = fallbackUrlType !== "none";
    const isFallbackPersistentAndSafe = isVercel || isProduction
      ? Boolean(neonUrl)
      : fallbackConfigured;
    const isEnvPinned = Boolean(process.env.DATABASE_OPERATING_MODE?.trim());
    const controlPlaneScope: "env_pinned" | "local_file" = isEnvPinned
      ? "env_pinned"
      : "local_file";
    const isControlPlaneSharedAcrossInstances = isEnvPinned;

    let warning: string | undefined;
    if ((isVercel || isProduction) && !neonUrl) {
      warning =
        "Production environment requires Neon Serverless PostgreSQL (DATABASE_URL / NEON_DATABASE_URL). Local database URLs are blocked in production.";
    } else if ((isVercel || isProduction) && !isEnvPinned) {
      warning =
        "Control-plane state and fencingToken are stored in a local JSON file (data/db-control-plane.json), which is not shared across serverless or multi-instance workers. Pin DATABASE_OPERATING_MODE=neon_primary in hosting environment variables.";
    } else if (!isVercel && !isProduction && !localUrl && !neonUrl) {
      warning =
        "No PostgreSQL connection URL found. Configure local PostgreSQL in DATABASE_URL (e.g. postgresql://postgres:...@127.0.0.1:5432/bishnu_dev).";
    }

    return {
      isVercel,
      isProduction,
      fallbackConfigured,
      fallbackUrlType,
      isFallbackPersistentAndSafe,
      controlPlaneScope,
      isControlPlaneSharedAcrossInstances,
      warning,
    };
  }

  /**
   * Read control-plane state with strict production and test isolation guards.
   */
  public getControlPlaneState(): DatabaseControlPlaneState {
    const now = Date.now();
    if (cachedControlPlane && now - lastControlPlaneReadAt < CONTROL_PLANE_CACHE_TTL_MS) {
      return cachedControlPlane;
    }

    const envMode = process.env.DATABASE_OPERATING_MODE?.toLowerCase();
    const isVercel = !!(process.env.VERCEL || process.env.VERCEL_ENV);
    const isProduction = process.env.NODE_ENV === "production";
    const isTest = process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);

    let stateFromFile: Partial<DatabaseControlPlaneState> | null = null;
    try {
      if (fs.existsSync(STATE_FILE_PATH)) {
        const raw = fs.readFileSync(STATE_FILE_PATH, "utf8").replace(/^\uFEFF/, "");
        stateFromFile = JSON.parse(raw);
      }
    } catch {
      // Ignore missing or unreadable state file
    }

    const prefersLocal = !isProduction && !isVercel && (isTest || isLocalPostgresUrl(process.env.DATABASE_URL));
    const defaultMode: DatabaseOperatingMode =
      isProduction || isVercel
        ? "neon_primary"
        : prefersLocal
        ? "local_development"
        : "neon_primary";

    const rawCandidate = (envMode || stateFromFile?.mode || defaultMode) as string;
    let resolvedMode: DatabaseOperatingMode =
      rawCandidate === "maintenance"
        ? "maintenance"
        : rawCandidate === "local_development"
        ? "local_development"
        : rawCandidate === "neon_primary"
        ? "neon_primary"
        : defaultMode; // Normalize retired emergency_fallback safely

    // Enforce Local PostgreSQL in automated tests unless testing maintenance mode
    if (isTest && !envMode && resolvedMode !== "maintenance") {
      resolvedMode = "local_development";
    }

    // Strict Production Guard: Mode C (Local PostgreSQL) is prohibited in production/Vercel
    if ((isProduction || isVercel) && resolvedMode === "local_development") {
      console.warn(
        "[Database Provider Manager] CRITICAL: Attempted to run local_development in production/Vercel. Enforcing Neon Primary mode."
      );
      resolvedMode = "neon_primary";
    }

    const activeProvider: ActiveDatabaseProvider =
      resolvedMode === "neon_primary"
        ? "neon-postgres"
        : resolvedMode === "maintenance"
        ? isProduction || isVercel
          ? "neon-postgres"
          : (stateFromFile?.activeProvider as string) === "neon-postgres"
          ? "neon-postgres"
          : "local-postgres"
        : "local-postgres";

    const authoritativeDatabase =
      resolvedMode === "neon_primary"
        ? "Neon Serverless PostgreSQL (Production Primary)"
        : resolvedMode === "local_development"
        ? "Local PostgreSQL (localhost:5432 Dev/Test)"
        : "Read-Only Maintenance Mode (Writes Blocked)";

    const writesEnabled = resolvedMode !== "maintenance";

    cachedControlPlane = {
      mode: resolvedMode,
      activeProvider,
      authoritativeDatabase,
      writesEnabled,
      fencingToken: stateFromFile?.fencingToken || 1,
      lastSwitchedAt: stateFromFile?.lastSwitchedAt || null,
      lastSwitchedBy: stateFromFile?.lastSwitchedBy || null,
      switchReason: stateFromFile?.switchReason || null,
      lastSyncAt: stateFromFile?.lastSyncAt || null,
      lastSyncStatus: stateFromFile?.lastSyncStatus || null,
      version: (stateFromFile?.version || 0) + 1,
    };
    lastControlPlaneReadAt = now;

    return cachedControlPlane;
  }

  public saveControlPlaneState(
    partial: Partial<DatabaseControlPlaneState>
  ): DatabaseControlPlaneState {
    const current = this.getControlPlaneState();
    const updated: DatabaseControlPlaneState = {
      ...current,
      ...partial,
      version: current.version + 1,
    };

    try {
      const dir = path.dirname(STATE_FILE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmpPath = `${STATE_FILE_PATH}.tmp.${Date.now()}`;
      fs.writeFileSync(tmpPath, JSON.stringify(updated, null, 2), "utf8");
      fs.renameSync(tmpPath, STATE_FILE_PATH);
    } catch (err: any) {
      console.warn(
        "[Database Provider Manager] Could not write control plane file:",
        redactErrorForLog(err)
      );
    }

    cachedControlPlane = updated;
    lastControlPlaneReadAt = Date.now();
    return updated;
  }

  public getOperatingMode(): DatabaseOperatingMode {
    return this.getControlPlaneState().mode;
  }

  public isCurrentProviderPostgres(): boolean {
    return true; // Unified PostgreSQL-only architecture
  }

  public assertWritableDatabase(): void {
    const mode = this.getOperatingMode();
    if (mode === "maintenance") {
      throw new MaintenanceModeError(
        "Database is currently in Maintenance / Read-Only mode. Orders, payments, and financial updates are suspended for data protection."
      );
    }
  }

  /**
   * Switch database operating mode with validation & audit tracking.
   */
  public async switchOperatingMode(params: {
    targetMode: DatabaseOperatingMode | string;
    adminUserId: string;
    reason: string;
    force?: boolean;
  }): Promise<{ success: boolean; state: DatabaseControlPlaneState; message: string }> {
    const { targetMode, adminUserId, reason, force } = params;

    if (!reason || reason.trim().length < 5) {
      throw new Error(
        "A clear administrative justification (at least 5 characters) is required to switch database operating mode."
      );
    }

    if (targetMode === "emergency_fallback") {
      throw new Error(
        "SWITCH REJECTED: Legacy SQLite emergency_fallback mode has been retired (see DATABASE.md). Use Neon PostgreSQL branches or Maintenance mode instead."
      );
    }

    const validTargets: DatabaseOperatingMode[] = [
      "neon_primary",
      "local_development",
      "maintenance",
    ];
    if (!validTargets.includes(targetMode as DatabaseOperatingMode)) {
      throw new Error(`Invalid target mode '${targetMode}'. Must be one of: ${validTargets.join(", ")}`);
    }

    const typedTarget = targetMode as DatabaseOperatingMode;
    const safety = this.getHostingSafetyAssessment();

    if ((safety.isProduction || safety.isVercel) && typedTarget === "local_development") {
      throw new Error(
        "SWITCH REJECTED: Mode C (Local Development) is prohibited in production environments. Real business traffic must use Neon Serverless PostgreSQL."
      );
    }

    const current = this.getControlPlaneState();
    if (current.mode === typedTarget) {
      return { success: true, state: current, message: `Operating mode is already ${typedTarget}.` };
    }

    const envMode = process.env.DATABASE_OPERATING_MODE?.toLowerCase();
    const enforceStrictSafety = safety.isProduction || safety.isVercel;
    if (envMode && envMode !== typedTarget && (enforceStrictSafety || !force)) {
      throw new Error(
        `SWITCH REJECTED: DATABASE_OPERATING_MODE is explicitly pinned to '${envMode}' in environment variables. Update hosting environment variables to coordinate across serverless instances.`
      );
    }

    if (typedTarget === "neon_primary") {
      const primaryHealth = await this.checkPrimaryHealth(true);
      if (primaryHealth.status === "unhealthy" && (enforceStrictSafety || !force)) {
        throw new Error(
          `SWITCH REJECTED: Primary Neon database health check failed: ${primaryHealth.error || "Cannot connect"}`
        );
      }
      if (primaryHealth.status === "not_configured" && (enforceStrictSafety || !force)) {
        throw new Error("SWITCH REJECTED: Neon PostgreSQL URL is not configured.");
      }
    } else if (typedTarget === "local_development") {
      const localHealth = await this.checkFallbackHealth(true);
      if (localHealth.status !== "healthy" && (enforceStrictSafety || !force)) {
        throw new Error(
          `SWITCH REJECTED: Local PostgreSQL health check failed: ${localHealth.error || "Cannot connect"}`
        );
      }
    }

    const newProvider: ActiveDatabaseProvider =
      typedTarget === "neon_primary"
        ? "neon-postgres"
        : typedTarget === "maintenance"
        ? current.activeProvider
        : "local-postgres";

    const authoritativeDatabase =
      typedTarget === "neon_primary"
        ? "Neon Serverless PostgreSQL (Production Primary)"
        : typedTarget === "local_development"
        ? "Local PostgreSQL (localhost:5432 Dev/Test)"
        : "Read-Only Maintenance Mode (Writes Blocked)";

    const writesEnabled = typedTarget !== "maintenance";
    const newFencingToken = current.fencingToken + 1;

    const updatedState = this.saveControlPlaneState({
      mode: typedTarget,
      activeProvider: newProvider,
      authoritativeDatabase,
      writesEnabled,
      fencingToken: newFencingToken,
      lastSwitchedAt: Date.now(),
      lastSwitchedBy: adminUserId,
      switchReason: reason,
    });

    console.log(
      `[Database Provider Manager] Switched mode from ${current.mode} to ${typedTarget} (Provider: ${newProvider}, Fencing Token: ${newFencingToken}) by ${adminUserId}`
    );

    const serverlessNotice =
      safety.isVercel || safety.isProduction
        ? ` Note: On serverless/multi-instance hosting, set DATABASE_OPERATING_MODE=${typedTarget} in environment variables for cross-instance persistence.`
        : "";

    return {
      success: true,
      state: updatedState,
      message: `Successfully switched database operating mode to ${typedTarget}.${serverlessNotice}`,
    };
  }

  /**
   * Health check for Neon PostgreSQL Primary.
   */
  public async checkPrimaryHealth(forceRefresh = false): Promise<ProviderHealthReport> {
    const now = Date.now();
    if (!forceRefresh && primaryHealthCache && now < primaryHealthCache.expiresAt) {
      return primaryHealthCache.report;
    }

    const neonUrl = this.resolveNeonUrl();
    if (!neonUrl) {
      const report: ProviderHealthReport = {
        status: "not_configured",
        latencyMs: 0,
        checkedAt: now,
        error: "Neon PostgreSQL URL is not configured.",
      };
      primaryHealthCache = { report, expiresAt: now + HEALTH_CACHE_TTL_MS };
      return report;
    }

    const start = Date.now();
    try {
      const pool = new NeonPool({ connectionString: neonUrl });
      try {
        await Promise.race([
          pool.query("SELECT 1 as ping"),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Health check timed out after 3500ms")), 3500)
          ),
        ]);
      } finally {
        await pool.end().catch(() => {});
      }

      const report: ProviderHealthReport = {
        status: "healthy",
        latencyMs: Date.now() - start,
        checkedAt: now,
      };
      primaryHealthCache = { report, expiresAt: now + HEALTH_CACHE_TTL_MS };
      return report;
    } catch (err: any) {
      const report: ProviderHealthReport = {
        status: "unhealthy",
        latencyMs: Date.now() - start,
        checkedAt: now,
        error: err?.message || "Failed to reach Neon PostgreSQL",
      };
      primaryHealthCache = { report, expiresAt: now + 5000 };
      return report;
    }
  }

  /**
   * Health check for Local PostgreSQL (Dev/Test).
   */
  public async checkFallbackHealth(forceRefresh = false): Promise<ProviderHealthReport> {
    const now = Date.now();
    if (!forceRefresh && localHealthCache && now < localHealthCache.expiresAt) {
      return localHealthCache.report;
    }

    const localUrl = this.resolveLocalPostgresUrl();
    if (!localUrl) {
      const report: ProviderHealthReport = {
        status: "not_configured",
        latencyMs: 0,
        checkedAt: now,
        error: "Local PostgreSQL URL is not configured.",
      };
      localHealthCache = { report, expiresAt: now + HEALTH_CACHE_TTL_MS };
      return report;
    }

    const start = Date.now();
    try {
      const pool = new PgPool({ connectionString: localUrl, connectionTimeoutMillis: 3000 });
      try {
        await Promise.race([
          pool.query("SELECT 1 as ping"),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Local PG health check timed out after 3000ms")), 3000)
          ),
        ]);
      } finally {
        await pool.end().catch(() => {});
      }

      const report: ProviderHealthReport = {
        status: "healthy",
        latencyMs: Date.now() - start,
        checkedAt: now,
      };
      localHealthCache = { report, expiresAt: now + HEALTH_CACHE_TTL_MS };
      return report;
    } catch (err: any) {
      const report: ProviderHealthReport = {
        status: "unhealthy",
        latencyMs: Date.now() - start,
        checkedAt: now,
        error: err?.message || "Failed to reach Local PostgreSQL",
      };
      localHealthCache = { report, expiresAt: now + 5000 };
      return report;
    }
  }

  public getActiveDb() {
    const state = this.getControlPlaneState();
    if (state.activeProvider === "neon-postgres") {
      return this.getNeonDb();
    }
    return this.getLocalPostgresDb();
  }

  /**
   * Transaction-capable Neon Serverless PostgreSQL Drizzle client (WebSocket Pool).
   */
  public getNeonDb() {
    const neonUrl = this.resolveNeonUrl();
    if (!neonUrl) {
      throw new Error(
        "Neon PostgreSQL URL is not configured. Check NEON_DATABASE_URL or DATABASE_URL."
      );
    }

    if (neonDrizzleInstance && neonPoolUrl === neonUrl) {
      return neonDrizzleInstance;
    }

    if (neonPoolInstance) {
      neonPoolInstance.end().catch(() => {});
    }

    neonPoolInstance = new NeonPool({ connectionString: neonUrl });
    neonPoolUrl = neonUrl;
    neonDrizzleInstance = drizzleNeon(neonPoolInstance, { schema: pgSchema });
    return neonDrizzleInstance;
  }

  /**
   * Transaction-capable Local PostgreSQL Drizzle client (pg Pool).
   */
  public getLocalPostgresDb() {
    const dbUrl = this.resolveLocalPostgresUrl();
    if (!dbUrl) {
      throw new Error(
        "Local PostgreSQL URL is not configured. Set DATABASE_URL to your local PostgreSQL connection string (postgresql://...)."
      );
    }

    const isVercel = !!(process.env.VERCEL || process.env.VERCEL_ENV);
    const isProduction = process.env.NODE_ENV === "production";
    if ((isProduction || isVercel) && isLocalPostgresUrl(dbUrl)) {
      throw new Error(
        "CRITICAL_DB_ERROR: Refusing to connect to localhost PostgreSQL in production/Vercel environment."
      );
    }

    if (localPgDrizzleInstance && localPgPoolUrl === dbUrl) {
      return localPgDrizzleInstance;
    }

    if (localPgPoolInstance) {
      localPgPoolInstance.end().catch(() => {});
    }

    localPgPoolInstance = new PgPool({
      connectionString: dbUrl,
      max: 10,
      connectionTimeoutMillis: 5000,
    });
    localPgPoolUrl = dbUrl;
    localPgDrizzleInstance = drizzleNodePg(localPgPoolInstance, { schema: pgSchema });
    return localPgDrizzleInstance;
  }
}

export function getDatabaseProviderManager(): DatabaseProviderManager {
  return DatabaseProviderManager.getInstance();
}
