import { NextRequest, NextResponse } from "next/server";
import { createVerificationToken, getAuthSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { safeApiError } from "@/lib/errors";

const sendOtpSchema = z.object({
  identifier: z.string().min(3),
  type: z.enum(["email_verify", "phone_otp", "password_reset"]),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(ip, "send_otp", { limit: 5, windowMs: 60 * 1000 });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Please wait ${rateCheck.retryAfterSec}s before requesting another OTP.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const validation = sendOtpSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { identifier, type } = validation.data;
    const cleanId = identifier.trim().toLowerCase();
    const isDevMode = process.env.NODE_ENV === "development";

    // Prevent account email enumeration on password_reset:
    // always return the same generic 200 shape whether or not the account exists.
    if (type === "password_reset") {
      const userExists = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, cleanId))
        .limit(1);

      const genericExpiresAt = Date.now() + 10 * 60 * 1000;
      const genericMessage =
        "If an account exists for this email address, a 6-digit verification code has been sent.";

      if (userExists.length === 0) {
        return NextResponse.json({
          success: true,
          message: genericMessage,
          expiresAt: genericExpiresAt,
        });
      }

      const { code, expiresAt } = await createVerificationToken(cleanId, type, 10);

      if (isDevMode) {
        console.log(`[Bishnu Studio Auth] [DEV] Generated OTP for ${cleanId} (${type}): ${code}`);
      }

      return NextResponse.json({
        success: true,
        message: genericMessage,
        expiresAt,
        ...(isDevMode ? { devCodeHint: code } : {}),
      });
    }

    const { code, expiresAt } = await createVerificationToken(cleanId, type, 10);

    // Log OTP strictly in local development mode (never in production, staging, or test)
    if (isDevMode) {
      console.log(`[Bishnu Studio Auth] [DEV] Generated OTP for ${cleanId} (${type}): ${code}`);
    }

    return NextResponse.json({
      success: true,
      message: `A 6-digit verification code has been sent to ${identifier}.`,
      expiresAt,
      ...(isDevMode ? { devCodeHint: code } : {}),
    });
  } catch (error: any) {
    return safeApiError(error, "Failed to generate verification code.", {
      context: "OTP Send",
    });
  }
}
