import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { users, orderFiles, verificationTokens } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import crypto from "crypto";
import * as authModule from "@/lib/auth";
import { deleteFileFromStorage } from "@/lib/storage";
import { POST as uploadHandler } from "@/app/api/files/upload/route";
import { POST as sendOtpHandler } from "@/app/api/auth/otp/send/route";

// Minimal valid 1x1 PNG buffer (passes magic-byte check)
const TINY_PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8ffff3f0005fe02fea7dc46000000000049454e44ae426082",
  "hex"
);

function makeUploadReq(category: string, filename = "test.png", ip = "10.0.8.1"): NextRequest {
  const form = new FormData();
  form.append("category", category);
  form.append("file", new File([TINY_PNG], filename, { type: "image/png" }));
  return new NextRequest("http://localhost:3000/api/files/upload", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: form,
  });
}

describe("ROADMAP Index 08 & 59: Upload Category Auth & OTP Security", () => {
  const runId = crypto.randomUUID().slice(0, 8);
  const custId = `usr_sec_cust_${runId}`;
  const adminId = `usr_sec_admin_${runId}`;
  const custEmail = `sec-cust-${runId}@example.com`;
  const missingEmail = `does-not-exist-${runId}@example.com`;
  const adminEmail = `sec-admin-${runId}@example.com`;
  const phoneBase = String(Math.floor(10000000 + Math.random() * 89999999));
  const uploadedFileIds: string[] = [];

  beforeAll(async () => {
    await db.insert(users).values([
      {
        id: custId,
        fullName: "Security Test Customer",
        email: custEmail,
        phone: `9${phoneBase}1`,
        passwordHash: "hash",
        role: "customer",
      },
      {
        id: adminId,
        fullName: "Security Test Admin",
        email: adminEmail,
        phone: `9${phoneBase}2`,
        passwordHash: "hash",
        role: "admin",
      },
    ]);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    if (uploadedFileIds.length > 0) {
      const files = await db
        .select()
        .from(orderFiles)
        .where(inArray(orderFiles.id, uploadedFileIds));
      for (const f of files) {
        await deleteFileFromStorage(f.storageKey).catch(() => {});
      }
      await db.delete(orderFiles).where(inArray(orderFiles.id, uploadedFileIds));
    }
    await db
      .delete(verificationTokens)
      .where(inArray(verificationTokens.identifier, [custEmail, missingEmail]));
    await db.delete(users).where(inArray(users.id, [custId, adminId]));
  });

  it("rejects customer uploading public product_image with HTTP 403", async () => {
    const spy = vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: custId, email: custEmail, role: "customer" },
    } as any);

    const res = await uploadHandler(makeUploadReq("product_image", "abuse.png", "10.0.8.11"));
    spy.mockRestore();

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toMatch(/administrators/i);
  });

  it("rejects generic upload with category=profile_picture with HTTP 403", async () => {
    const spy = vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: custId, email: custEmail, role: "customer" },
    } as any);

    const res = await uploadHandler(makeUploadReq("profile_picture", "avatar.png", "10.0.8.12"));
    spy.mockRestore();

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toMatch(/\/api\/account\/avatar/);
  });

  it("rejects invalid file category with HTTP 400", async () => {
    const spy = vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: custId, email: custEmail, role: "customer" },
    } as any);

    const res = await uploadHandler(makeUploadReq("arbitrary_evil_cat", "bad.png", "10.0.8.13"));
    spy.mockRestore();

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/Invalid file category/i);
  });

  it("still permits admin to upload category=product_image", async () => {
    const spy = vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: adminId, email: adminEmail, role: "admin" },
    } as any);

    const res = await uploadHandler(makeUploadReq("product_image", "qr.png", "10.0.8.14"));
    spy.mockRestore();

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.file?.fileId).toBeDefined();
    uploadedFileIds.push(body.file.fileId);
  });

  it("returns identical generic HTTP 200 without enumeration, token creation, OTP log, or devCodeHint", async () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    try {
      const missingRes = await sendOtpHandler(
        new NextRequest("http://localhost:3000/api/auth/otp/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.0.8.21",
          },
          body: JSON.stringify({ identifier: missingEmail, type: "password_reset" }),
        })
      );

      const existingRes = await sendOtpHandler(
        new NextRequest("http://localhost:3000/api/auth/otp/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.0.8.22",
          },
          body: JSON.stringify({ identifier: custEmail, type: "password_reset" }),
        })
      );

      expect(missingRes.status).toBe(200);
      expect(existingRes.status).toBe(200);

      const missingBody = await missingRes.json();
      const existingBody = await existingRes.json();

      expect(missingBody.message).toBe(existingBody.message);
      expect(missingBody.devCodeHint).toBeUndefined();
      expect(existingBody.devCodeHint).toBeUndefined();

      // Raw OTP must never be logged outside development
      const loggedOtp = logSpy.mock.calls.some((args) =>
        args.join(" ").includes("Generated OTP")
      );
      expect(loggedOtp).toBe(false);

      // Non-existing account must NOT generate a token row
      const missingTokens = await db
        .select()
        .from(verificationTokens)
        .where(eq(verificationTokens.identifier, missingEmail));
      expect(missingTokens).toHaveLength(0);
    } finally {
      logSpy.mockRestore();
    }
  });

  it("never logs raw OTP or returns devCodeHint when NODE_ENV=production", async () => {
    const origNodeEnv = process.env.NODE_ENV;
    (process.env as any).NODE_ENV = "production";
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const tokenSpy = vi
      .spyOn(authModule, "createVerificationToken")
      .mockResolvedValue({ code: "654321", expiresAt: Date.now() + 600_000 });

    try {
      const res = await sendOtpHandler(
        new NextRequest("http://localhost:3000/api/auth/otp/send", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "10.0.8.23",
          },
          body: JSON.stringify({ identifier: custEmail, type: "email_verify" }),
        })
      );

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.devCodeHint).toBeUndefined();
      const loggedOtp = logSpy.mock.calls.some((args) =>
        args.join(" ").includes("654321")
      );
      expect(loggedOtp).toBe(false);
    } finally {
      tokenSpy.mockRestore();
      (process.env as any).NODE_ENV = origNodeEnv;
      logSpy.mockRestore();
    }
  });
});
