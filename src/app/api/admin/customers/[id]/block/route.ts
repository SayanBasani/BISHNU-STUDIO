import { NextRequest, NextResponse } from "next/server";
import { getAuthSession, blockCustomer } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { z } from "zod";
import { safeApiError } from "@/lib/errors";

const blockSchema = z.object({
  reason: z.string().min(3, "Reason must be at least 3 characters"),
  category: z.enum(["spam", "abusive", "fraud", "misuse", "other"]).default("other"),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthSession();
    if (!auth?.user || auth.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (id === auth.user.id) {
      return NextResponse.json(
        { error: "You cannot block your own administrative account." },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const validation = blockSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { reason, category } = validation.data;

    await blockCustomer({
      userId: id,
      adminId: auth.user.id,
      reason,
      category,
    });

    const ip = getClientIp(req);
    await logAuditEvent({
      userId: auth.user.id,
      action: "block_customer",
      entityType: "user",
      entityId: id,
      details: { reason, category },
      ipAddress: ip,
    });

    // Customer Notification
    try {
      const { createNotification } = await import("@/lib/notifications");
      await createNotification({
        recipientType: "customer",
        recipientId: id,
        category: "account",
        eventType: "account_blocked",
        title: "Account Restricted",
        message: `Your Bishnu Studio account has been restricted by administration. Reason: ${reason}. You may submit an appeal from the login page.`,
        entityType: "user",
        entityId: id,
        priority: "urgent",
      });
    } catch (notifErr) {
      console.error("Failed to dispatch block notification:", notifErr);
    }

    return NextResponse.json({
      success: true,
      message: "Customer account successfully blocked and all active sessions terminated.",
    });
  } catch (error: any) {
    return safeApiError(error, "Failed to block customer.", {
      context: "Block Customer",
      allowMessagePatterns: [
        /^Customer not found$/i,
        /^Admin accounts cannot be blocked$/i,
      ],
    });
  }
}
