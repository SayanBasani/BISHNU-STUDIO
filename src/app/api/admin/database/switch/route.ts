import { NextRequest, NextResponse } from "next/server";
import {
  getAuthSession,
  verifyPassword,
  verifyAdminEnvPassword,
} from "@/lib/auth";
import { getDatabaseProviderManager, DatabaseOperatingMode } from "@/lib/db-provider";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { safeApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthSession();
    if (!auth?.user || auth.user.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden. Super-Administrator privileges required to change database configuration." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { targetMode, reason, confirmation, adminPassword } = body;

    const validModes: DatabaseOperatingMode[] = [
      "neon_primary",
      "local_development",
      "maintenance",
    ];

    if (targetMode === "emergency_fallback") {
      return NextResponse.json(
        {
          error:
            "SQLite emergency_fallback mode has been retired under our PostgreSQL-only architecture (DATABASE.md).",
        },
        { status: 400 }
      );
    }

    if (!targetMode || !validModes.includes(targetMode)) {
      return NextResponse.json(
        { error: `Invalid target mode. Must be one of: ${validModes.join(", ")}` },
        { status: 400 }
      );
    }

    if (!reason || typeof reason !== "string" || reason.trim().length < 5) {
      return NextResponse.json(
        { error: "A clear operational justification (at least 5 characters) is required for database mode switching." },
        { status: 400 }
      );
    }

    // Require BOTH explicit confirmation string AND administrator password
    if (confirmation !== "CONFIRM") {
      return NextResponse.json(
        { error: "Explicit confirmation required. Please type 'CONFIRM' to verify mode change." },
        { status: 400 }
      );
    }

    if (!adminPassword || typeof adminPassword !== "string" || adminPassword.trim().length === 0) {
      return NextResponse.json(
        { error: "Administrator password is required to switch database operating mode." },
        { status: 401 }
      );
    }

    // Verify password against DB user record first, then pure read-only env admin credentials
    // Never silently skip verification if adminRows is empty.
    const adminRows = await db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, auth.user.id))
      .limit(1);

    let isPasswordValid = false;
    const auditUserId = adminRows.length > 0 ? auth.user.id : null;
    if (adminRows.length > 0 && adminRows[0].passwordHash) {
      isPasswordValid = await verifyPassword(adminPassword, adminRows[0].passwordHash);
    }
    if (!isPasswordValid && auth.user.email) {
      isPasswordValid = await verifyAdminEnvPassword(auth.user.email, adminPassword);
    }

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid administrator password. Database switch denied." },
        { status: 401 }
      );
    }

    const manager = getDatabaseProviderManager();
    const previousState = manager.getControlPlaneState();
    const previousMode = previousState.mode;

    if (previousMode === targetMode) {
      return NextResponse.json({
        success: true,
        message: `Operating mode is already ${targetMode}.`,
        previousMode,
        state: previousState,
      });
    }

    // Reject pinned env override before recording any pre-switch audit log
    const envMode = process.env.DATABASE_OPERATING_MODE?.toLowerCase();
    if (envMode && envMode !== targetMode) {
      return NextResponse.json(
        {
          error: `SWITCH REJECTED: DATABASE_OPERATING_MODE is explicitly pinned to '${envMode}' in environment variables. Update hosting environment variables to coordinate across serverless instances.`,
        },
        { status: 400 }
      );
    }

    const ipAddress = getClientIp(req);
    const trimmedReason = reason.trim();

    // When entering read-only maintenance mode, record the audit log BEFORE flipping the write guard
    // so the event persists reliably instead of being dropped by MaintenanceModeError.
    if (targetMode === "maintenance") {
      await logAuditEvent({
        userId: auditUserId,
        action: "database_mode_switch",
        entityType: "settings",
        entityId: "database_control_plane",
        details: {
          previousMode,
          targetMode,
          newMode: targetMode,
          activeProvider: previousState.activeProvider,
          fencingToken: previousState.fencingToken + 1,
          actorUserId: auth.user.id,
          actorEmail: auth.user.email || null,
          reason: trimmedReason,
        },
        ipAddress,
      });
    }

    const result = await manager.switchOperatingMode({
      targetMode,
      adminUserId: auth.user.id,
      reason: trimmedReason,
    });

    // When leaving maintenance or switching between writable PostgreSQL modes,
    // record the audit event AFTER switching (when DB is confirmed writable).
    if (targetMode !== "maintenance") {
      await logAuditEvent({
        userId: auditUserId,
        action: "database_mode_switch",
        entityType: "settings",
        entityId: "database_control_plane",
        details: {
          previousMode,
          targetMode,
          newMode: result.state.mode,
          activeProvider: result.state.activeProvider,
          fencingToken: result.state.fencingToken,
          actorUserId: auth.user.id,
          actorEmail: auth.user.email || null,
          reason: trimmedReason,
        },
        ipAddress,
      });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      previousMode,
      state: result.state,
    });
  } catch (error: any) {
    return safeApiError(error, "Failed to switch database operating mode.", {
      context: "Database Switch API",
      allowMessagePatterns: [
        /^SWITCH REJECTED:/i,
        /^Invalid target mode/i,
        /^A clear administrative justification/i,
      ],
    });
  }
}
