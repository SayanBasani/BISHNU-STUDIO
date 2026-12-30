import { NextRequest, NextResponse } from "next/server";
import { getAuthSession, revokeSessionById, clearSessionCookie } from "@/lib/auth";
import { logAuthEvent } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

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
      }
    }
    await clearSessionCookie();
    return NextResponse.json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    await clearSessionCookie();
    return NextResponse.json({ success: true });
  }
}
