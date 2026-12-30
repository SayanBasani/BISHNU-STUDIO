import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { GET as getStatus } from "@/app/api/admin/database/status/route";
import { POST as postSwitch } from "@/app/api/admin/database/switch/route";
import { GET as getHistory } from "@/app/api/admin/database/history/route";
import { getDatabaseProviderManager } from "@/lib/db-provider";
import { hashPassword } from "@/lib/auth";
import * as authModule from "@/lib/auth";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";

// Mock authentication session
vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  return {
    ...actual,
    getAuthSession: vi.fn().mockImplementation(async () => ({
      user: {
        id: "usr_admin_001",
        email: "admin@bishnustudio.com",
        role: "admin",
        fullName: "System Admin",
      },
    })),
  };
});

describe("BS-DB-01: Admin Database Management API Routes", () => {
  const stateFilePath = path.resolve(process.cwd(), "data/db-control-plane.json");
  let savedStateFile: string | null = null;
  let origEnvMode: string | undefined;
  let origAdminEmail: string | undefined;
  let origAdminPass: string | undefined;
  let origAdminHash: string | undefined;

  beforeEach(() => {
    savedStateFile = fs.existsSync(stateFilePath)
      ? fs.readFileSync(stateFilePath, "utf8")
      : null;
    origEnvMode = process.env.DATABASE_OPERATING_MODE;
    origAdminEmail = process.env.ADMIN_EMAIL;
    origAdminPass = process.env.ADMIN_PASSWORD;
    origAdminHash = process.env.ADMIN_PASSWORD_HASH;
    delete process.env.DATABASE_OPERATING_MODE;
  });

  afterEach(async () => {
    if (savedStateFile !== null) {
      fs.writeFileSync(stateFilePath, savedStateFile, "utf8");
    } else if (fs.existsSync(stateFilePath)) {
      try {
        fs.unlinkSync(stateFilePath);
      } catch {}
    }

    if (origEnvMode !== undefined) process.env.DATABASE_OPERATING_MODE = origEnvMode;
    else delete process.env.DATABASE_OPERATING_MODE;
    if (origAdminEmail !== undefined) process.env.ADMIN_EMAIL = origAdminEmail;
    else delete process.env.ADMIN_EMAIL;
    if (origAdminPass !== undefined) process.env.ADMIN_PASSWORD = origAdminPass;
    else delete process.env.ADMIN_PASSWORD;
    if (origAdminHash !== undefined) process.env.ADMIN_PASSWORD_HASH = origAdminHash;
    else delete process.env.ADMIN_PASSWORD_HASH;

    // Ensure cached control plane resets back to writable local_development
    const manager = getDatabaseProviderManager();
    manager.saveControlPlaneState({
      mode: "local_development",
      activeProvider: "local-postgres",
      writesEnabled: true,
    });
    vi.mocked(authModule.getAuthSession).mockResolvedValue({
      user: {
        id: "usr_admin_001",
        email: "admin@bishnustudio.com",
        role: "admin",
        fullName: "System Admin",
      },
    } as any);
  });

  it("GET /api/admin/database/status should return control plane and health diagnostics", async () => {
    const req = new NextRequest("http://localhost:3000/api/admin/database/status");
    const res = await getStatus(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.controlPlane).toBeDefined();
    expect(body.controlPlane.mode).toBeDefined();
    expect(body.health).toBeDefined();
    expect(body.health.primary).toBeDefined();
    expect(body.health.fallback).toBeDefined();
    expect(body.hostingSafety).toBeDefined();
    expect(body.syncSummary).toBeDefined();
  });

  it("POST /api/admin/database/switch should reject request with missing confirmation", async () => {
    const req = new NextRequest("http://localhost:3000/api/admin/database/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetMode: "maintenance",
        reason: "Test switch",
        confirmation: "WRONG",
      }),
    });

    const res = await postSwitch(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/Explicit confirmation required/i);
  });

  it("POST /api/admin/database/switch should require adminPassword even when CONFIRM is provided", async () => {
    const req = new NextRequest("http://localhost:3000/api/admin/database/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetMode: "maintenance",
        reason: "Missing password test",
        confirmation: "CONFIRM",
      }),
    });

    const res = await postSwitch(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toMatch(/password is required/i);
  });

  it("POST /api/admin/database/switch should reject wrong password for env-only admin (no DB row)", async () => {
    process.env.ADMIN_EMAIL = "envonly@bishnustudio.com";
    process.env.ADMIN_PASSWORD = "CorrectEnvPassword!123";
    delete process.env.ADMIN_PASSWORD_HASH;

    vi.mocked(authModule.getAuthSession).mockResolvedValue({
      user: {
        id: "usr_env_only_nonexistent",
        email: "envonly@bishnustudio.com",
        role: "admin",
        fullName: "Env Only Admin",
      },
    } as any);

    const req = new NextRequest("http://localhost:3000/api/admin/database/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetMode: "maintenance",
        reason: "Wrong env password switch attempt",
        confirmation: "CONFIRM",
        adminPassword: "WrongPassword",
      }),
    });

    const res = await postSwitch(req);
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toMatch(/Invalid administrator password/i);
  });

  it("POST /api/admin/database/switch should enter maintenance cleanly (HTTP 200), record real previousMode, and exit via env-admin password", async () => {
    const runId = crypto.randomUUID().slice(0, 8);
    const dbAdminId = `usr_sw_admin_${runId}`;
    const dbAdminEmail = `sw-admin-${runId}@bishnustudio.com`;
    const dbAdminPass = "SwitchAdminPass!99";
    const dbAdminPhone = `9${String(Math.floor(100000000 + Math.random() * 899999999))}`;
    const createdAuditIds: string[] = [];

    process.env.ADMIN_EMAIL = dbAdminEmail;
    process.env.ADMIN_PASSWORD = dbAdminPass;
    delete process.env.ADMIN_PASSWORD_HASH;

    await db.insert(users).values({
      id: dbAdminId,
      fullName: "Switch Test Admin",
      email: dbAdminEmail,
      phone: dbAdminPhone,
      passwordHash: await hashPassword(dbAdminPass),
      role: "admin",
      isEmailVerified: true,
      isPhoneVerified: true,
    });

    try {
      vi.mocked(authModule.getAuthSession).mockResolvedValue({
        user: {
          id: dbAdminId,
          email: dbAdminEmail,
          role: "admin",
          fullName: "Switch Test Admin",
        },
      } as any);

      // 1. Switch local_development -> maintenance
      const toMaintRes = await postSwitch(
        new NextRequest("http://localhost:3000/api/admin/database/switch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetMode: "maintenance",
            reason: "Entering maintenance for Index 06 verification",
            confirmation: "CONFIRM",
            adminPassword: dbAdminPass,
          }),
        })
      );

      expect(toMaintRes.status).toBe(200);
      const toMaintBody = await toMaintRes.json();
      expect(toMaintBody.success).toBe(true);
      expect(toMaintBody.previousMode).toBe("local_development");
      expect(toMaintBody.state.mode).toBe("maintenance");

      // Audit log MUST have persisted with accurate previousMode before locking writes
      const [enterAudit] = await db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.userId, dbAdminId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(1);

      expect(enterAudit).toBeDefined();
      createdAuditIds.push(enterAudit.id);
      const enterDetails = JSON.parse(enterAudit.detailsJson || "{}");
      expect(enterDetails.previousMode).toBe("local_development");
      expect(enterDetails.targetMode).toBe("maintenance");

      // 2. Switch maintenance -> local_development using env-only identity
      vi.mocked(authModule.getAuthSession).mockResolvedValue({
        user: {
          id: `usr_env_exit_${runId}`,
          email: dbAdminEmail,
          role: "admin",
          fullName: "Env Only Exit Admin",
        },
      } as any);

      const exitRes = await postSwitch(
        new NextRequest("http://localhost:3000/api/admin/database/switch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetMode: "local_development",
            reason: "Exiting maintenance after Index 06 verification",
            confirmation: "CONFIRM",
            adminPassword: dbAdminPass,
          }),
        })
      );

      expect(exitRes.status).toBe(200);
      const exitBody = await exitRes.json();
      expect(exitBody.success).toBe(true);
      expect(exitBody.previousMode).toBe("maintenance");
      expect(exitBody.state.mode).toBe("local_development");

      const exitAudits = await db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.entityId, "database_control_plane"))
        .orderBy(desc(auditLogs.createdAt))
        .limit(5);

      const exitAudit = exitAudits.find((a) =>
        (a.detailsJson || "").includes(`usr_env_exit_${runId}`)
      );

      expect(exitAudit).toBeDefined();
      createdAuditIds.push(exitAudit!.id);
      const exitDetails = JSON.parse(exitAudit!.detailsJson || "{}");
      expect(exitDetails.previousMode).toBe("maintenance");
      expect(exitDetails.targetMode).toBe("local_development");
      expect(exitDetails.actorEmail).toBe(dbAdminEmail);
    } finally {
      // Ensure writable mode before cleanup
      getDatabaseProviderManager().saveControlPlaneState({
        mode: "local_development",
        activeProvider: "local-postgres",
        writesEnabled: true,
      });
      for (const id of createdAuditIds) {
        await db.delete(auditLogs).where(eq(auditLogs.id, id));
      }
      await db.delete(users).where(eq(users.id, dbAdminId));
    }
  });

  it("GET /api/admin/database/history should return array of synchronization history", async () => {
    const req = new NextRequest("http://localhost:3000/api/admin/database/history");
    const res = await getHistory(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(Array.isArray(body.history)).toBe(true);
  });
});
