import { NextRequest, NextResponse } from "next/server";
import { getAuthSession, unblockCustomer } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { safeApiError } from "@/lib/errors";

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

    await unblockCustomer({
      userId: id,
      adminId: auth.user.id,
    });

    const ip = getClientIp(req);
    await logAuditEvent({
      userId: auth.user.id,
      action: "unblock_customer",
      entityType: "user",
      entityId: id,
      ipAddress: ip,
    });

    // Customer Notification
    try {
      const { createNotification } = await import("@/lib/notifications");
      await createNotification({
        recipientType: "customer",
        recipientId: id,
        category: "account",
        eventType: "account_unblocked",
        title: "Account Restored",
        message: "Your Bishnu Studio account has been reviewed and restored to active status. You can now access all services.",
        entityType: "user",
        entityId: id,
        priority: "high",
      });
    } catch (notifErr) {
      console.error("Failed to dispatch unblock notification:", notifErr);
    }

    return NextResponse.json({
      success: true,
      message: "Customer account restored to active status successfully.",
    });
  } catch (error: any) {
    return safeApiError(error, "Failed to unblock customer.", {
      context: "Unblock Customer",
      allowMessagePatterns: [/^Customer not found$/i],
    });
  }
}
