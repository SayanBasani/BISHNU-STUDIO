import { NextRequest, NextResponse } from "next/server";
import { getAuthSession, revokeSessionById, clearSessionCookie } from "@/lib/auth";
import { logAuthEvent, logAuditEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthSession();
    const ip = getClientIp(req);
    const userAgent = req.headers.get("user-agent") || undefined;

    if (auth?.session) {
      await revokeSessionById(auth.session.id);
      if (auth.user) {
        await logAuthEvent({
          userId: auth.user.id,
          email: auth.user.email,
          eventType: "logout",
          ipAddress: ip,
          userAgent,
          status: "success",
        });

        await logAuditEvent({
          userId: auth.user.id,
          action: "admin_portal_logout",
          entityType: "auth",
          entityId: auth.user.id,
          ipAddress: ip,
        });
      }
    }

    await clearSessionCookie();
    return NextResponse.json({
      success: true,
      message: "Admin logged out successfully",
    });
  } catch (error) {
    await clearSessionCookie();
    return NextResponse.json({ success: true });
  }
}
