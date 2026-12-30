import { NextRequest, NextResponse } from "next/server";
import {
  getAuthSession,
  getUserSessions,
  clearSessionMemoryCache,
} from "@/lib/auth";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { and, eq, ne } from "drizzle-orm";
import { safeApiError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await getAuthSession();
    if (!auth?.user || !auth?.session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const activeSessions = await getUserSessions(auth.user.id);
    const sanitized = activeSessions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent || "Unknown device",
      ipAddress: s.ipAddress || "Unknown IP",
      lastActiveAt: Number(s.lastActiveAt || s.createdAt),
      createdAt: Number(s.createdAt),
      isCurrent: s.id === auth.session.id,
    }));

    return NextResponse.json({
      success: true,
      sessions: sanitized,
    });
  } catch (error) {
    return safeApiError(error, "Failed to load active sessions.", {
      context: "Account Sessions List",
    });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await getAuthSession();
    if (!auth?.user || !auth?.session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const mode = req.nextUrl.searchParams.get("mode");
    const sessionId = req.nextUrl.searchParams.get("sessionId");

    if (mode === "others") {
      clearSessionMemoryCache();
      await db
        .delete(sessions)
        .where(
          and(
            eq(sessions.userId, auth.user.id),
            ne(sessions.id, auth.session.id)
          )
        );
      return NextResponse.json({
        success: true,
        message: "Signed out of all other devices.",
      });
    }

    if (!sessionId) {
      return NextResponse.json(
        { error: "Provide sessionId or mode=others." },
        { status: 400 }
      );
    }

    if (sessionId === auth.session.id) {
      return NextResponse.json(
        { error: "Use Sign Out to end your current session." },
        { status: 400 }
      );
    }

    const targetRows = await db
      .select({ id: sessions.id })
      .from(sessions)
      .where(
        and(eq(sessions.id, sessionId), eq(sessions.userId, auth.user.id))
      )
      .limit(1);

    if (targetRows.length === 0) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    clearSessionMemoryCache();
    await db
      .delete(sessions)
      .where(
        and(eq(sessions.id, sessionId), eq(sessions.userId, auth.user.id))
      );

    return NextResponse.json({
      success: true,
      message: "Device session revoked.",
    });
  } catch (error) {
    return safeApiError(error, "Failed to revoke session.", {
      context: "Account Session Revoke",
    });
  }
}
