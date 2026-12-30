import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthSession } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { safeApiError } from "@/lib/errors";
import { getClientIp } from "@/lib/rate-limit";
import { cleanupExpiredPrintDocuments } from "@/lib/retention";

export const dynamic = "force-dynamic";

const cleanupSchema = z
  .object({
    dryRun: z.boolean().optional().default(false),
    limit: z.number().int().min(1).max(200).optional().default(100),
  })
  .optional()
  .default({ dryRun: false, limit: 100 });

function hasValidCronSecret(req: NextRequest): boolean {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  if (!configuredSecret) return false;
  const header = req.headers.get("authorization") || "";
  const prefix = "Bearer ";
  if (!header.startsWith(prefix)) return false;
  const provided = header.slice(prefix.length).trim();
  if (provided.length !== configuredSecret.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(provided, "utf8"),
    Buffer.from(configuredSecret, "utf8")
  );
}

/**
 * POST /api/admin/files/cleanup-expired
 * Scheduled cron or manual admin action to shred expired print source documents
 * while leaving payment proofs, refund receipts, and active order files intact.
 */
export async function POST(req: NextRequest) {
  try {
    const isCronAuthorized = hasValidCronSecret(req);
    const auth = isCronAuthorized ? null : await getAuthSession();

    if (!isCronAuthorized && (!auth?.user || auth.user.role !== "admin")) {
      return NextResponse.json(
        { error: "Unauthorized. Admin access or valid cron bearer token required." },
        { status: 401 }
      );
    }

    let rawBody: unknown = {};
    try {
      const text = await req.text();
      if (text.trim()) {
        rawBody = JSON.parse(text);
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = cleanupSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid cleanup options." },
        { status: 400 }
      );
    }

    const result = await cleanupExpiredPrintDocuments({
      dryRun: parsed.data.dryRun,
      limit: parsed.data.limit,
    });

    if (!result.dryRun && result.deletedCount > 0) {
      await logAuditEvent({
        userId: auth?.user?.id || null,
        action: "expired_print_files_cleaned",
        entityType: "file",
        details: {
          triggeredBy: isCronAuthorized ? "cron_secret" : auth?.user?.email || "admin",
          deletedCount: result.deletedCount,
          deletedFileIds: result.deletedFileIds,
          skippedActiveOrderCount: result.skippedActiveOrderCount,
        },
        ipAddress: getClientIp(req),
      });
    }

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    return safeApiError(error, "Failed to clean up expired print documents.", {
      context: "Retention Cleanup API Error",
    });
  }
}
