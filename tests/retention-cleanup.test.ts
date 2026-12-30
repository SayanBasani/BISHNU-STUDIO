import { describe, it, expect, beforeEach } from "vitest";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { db } from "@/db";
import { orderFiles, orders, users } from "@/db/schema";
import { saveFileToStorage, deleteFileFromStorage, LocalStorageAdapter } from "@/lib/storage";
import { cleanupExpiredPrintDocuments } from "@/lib/retention";
import { eq } from "drizzle-orm";

describe("ROADMAP Index 43: Automated Expired Print Document Retention Cleanup", () => {
  const testUserId = `usr_ret_${crypto.randomUUID().slice(0, 8)}`;
  const completedOrderId = `ord_ret_done_${crypto.randomUUID().slice(0, 8)}`;
  const activeOrderId = `ord_ret_act_${crypto.randomUUID().slice(0, 8)}`;
  const createdStorageKeys: string[] = [];

  beforeEach(async () => {
    await db
      .insert(users)
      .values({
        id: testUserId,
        fullName: "Retention QA User",
        email: `ret_${Date.now()}_${Math.random()}@example.com`,
        phone: "9876500099",
        passwordHash: "hash",
        role: "customer",
        isEmailVerified: true,
        isPhoneVerified: true,
      })
      .onConflictDoNothing();

    await db
      .insert(orders)
      .values([
        {
          id: completedOrderId,
          orderReference: `BS-2612-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
          customerId: testUserId,
          orderType: "print_service",
          subtotal: 50,
          discount: 0,
          additionalCharges: 0,
          totalAmount: 50,
          paymentStatus: "paid",
          paymentMethod: "cash_on_collection",
          orderStatus: "completed",
          deliveryType: "store_pickup",
        },
        {
          id: activeOrderId,
          orderReference: `BS-2612-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
          customerId: testUserId,
          orderType: "print_service",
          subtotal: 50,
          discount: 0,
          additionalCharges: 0,
          totalAmount: 50,
          paymentStatus: "paid",
          paymentMethod: "cash_on_collection",
          orderStatus: "processing",
          deliveryType: "store_pickup",
        },
      ])
      .onConflictDoNothing();
  });

  it("shreds expired print documents on completed orders while preserving active orders and payment proofs", async () => {
    const adapter = new LocalStorageAdapter();
    const expiredAt = Date.now() - 60_000;
    const samplePdf = Buffer.from("%PDF-1.4\n%test\n");
    const samplePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    const storedExpiredPrint = await saveFileToStorage(
      samplePdf,
      "aadhaar.pdf",
      "pvc_document",
      "application/pdf",
      1
    );
    const storedActivePrint = await saveFileToStorage(
      samplePdf,
      "active_doc.pdf",
      "general_document",
      "application/pdf",
      1
    );
    const storedPaymentProof = await saveFileToStorage(
      samplePng,
      "upi_proof.png",
      "payment_proof",
      "image/png",
      1
    );

    createdStorageKeys.push(
      storedExpiredPrint.storageKey,
      storedActivePrint.storageKey,
      storedPaymentProof.storageKey
    );

    const fExpiredId = `fil_exp_${crypto.randomUUID().slice(0, 8)}`;
    const fActiveId = `fil_act_${crypto.randomUUID().slice(0, 8)}`;
    const fPayId = `fil_pay_${crypto.randomUUID().slice(0, 8)}`;

    await db.insert(orderFiles).values([
      {
        id: fExpiredId,
        orderId: completedOrderId,
        uploadedByUserId: testUserId,
        originalFilename: "aadhaar.pdf",
        storedFilename: storedExpiredPrint.storedFilename,
        storageKey: storedExpiredPrint.storageKey,
        fileSize: samplePdf.length,
        mimeType: "application/pdf",
        fileCategory: "pvc_document",
        retentionExpiresAt: expiredAt,
        isDeleted: false,
      },
      {
        id: fActiveId,
        orderId: activeOrderId,
        uploadedByUserId: testUserId,
        originalFilename: "active_doc.pdf",
        storedFilename: storedActivePrint.storedFilename,
        storageKey: storedActivePrint.storageKey,
        fileSize: samplePdf.length,
        mimeType: "application/pdf",
        fileCategory: "general_document",
        retentionExpiresAt: expiredAt,
        isDeleted: false,
      },
      {
        id: fPayId,
        orderId: completedOrderId,
        uploadedByUserId: testUserId,
        originalFilename: "upi_proof.png",
        storedFilename: storedPaymentProof.storedFilename,
        storageKey: storedPaymentProof.storageKey,
        fileSize: samplePng.length,
        mimeType: "image/png",
        fileCategory: "payment_proof",
        retentionExpiresAt: expiredAt,
        isDeleted: false,
      },
    ]);

    const dryRunRes = await cleanupExpiredPrintDocuments({ dryRun: true, limit: 200 });
    expect(dryRunRes.deletedFileIds).toContain(fExpiredId);
    expect(dryRunRes.deletedFileIds).not.toContain(fActiveId);
    expect(dryRunRes.deletedFileIds).not.toContain(fPayId);
    expect(await adapter.fileExists(storedExpiredPrint.storageKey)).toBe(true);

    const liveRes = await cleanupExpiredPrintDocuments({ dryRun: false, limit: 200 });
    expect(liveRes.deletedFileIds).toContain(fExpiredId);
    expect(liveRes.deletedFileIds).not.toContain(fActiveId);
    expect(liveRes.deletedFileIds).not.toContain(fPayId);

    // Physical file deleted for expired print doc, kept for active order and payment proof
    expect(await adapter.fileExists(storedExpiredPrint.storageKey)).toBe(false);
    expect(await adapter.fileExists(storedActivePrint.storageKey)).toBe(true);
    expect(await adapter.fileExists(storedPaymentProof.storageKey)).toBe(true);

    const [expiredRow] = await db
      .select({ isDeleted: orderFiles.isDeleted })
      .from(orderFiles)
      .where(eq(orderFiles.id, fExpiredId));
    const [activeRow] = await db
      .select({ isDeleted: orderFiles.isDeleted })
      .from(orderFiles)
      .where(eq(orderFiles.id, fActiveId));
    const [payRow] = await db
      .select({ isDeleted: orderFiles.isDeleted })
      .from(orderFiles)
      .where(eq(orderFiles.id, fPayId));

    expect(expiredRow?.isDeleted).toBe(true);
    expect(activeRow?.isDeleted).toBe(false);
    expect(payRow?.isDeleted).toBe(false);

    // Clean up test fixtures from disk
    for (const k of createdStorageKeys) {
      await deleteFileFromStorage(k).catch(() => {});
    }
    const dirCheck = path.resolve(process.cwd(), "uploads");
    expect(fs.existsSync(dirCheck)).toBe(true);
  });
});
