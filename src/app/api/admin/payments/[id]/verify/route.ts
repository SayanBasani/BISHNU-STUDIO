import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/db";
import { paymentSubmissions, orders, payments } from "@/db/schema";
import { recordOrderEvent } from "@/lib/order-timeline";
import { logAuditEvent } from "@/lib/audit";
import { TransactionDomainError, mapTransactionErrorToResponse } from "@/lib/tx";
import { and, eq, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";
import { redactErrorForLog } from "@/lib/log-sanitizer";

export const dynamic = "force-dynamic";

const verifySchema = z.object({
  verificationNote: z.string().optional(),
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

    let note = "";
    try {
      const body = await req.json();
      const validation = verifySchema.safeParse(body);
      if (validation.success && validation.data.verificationNote) {
        note = validation.data.verificationNote.trim();
      }
    } catch {}

    const txResult = await db.transaction(async (tx) => {
      // Lock submission row first so concurrent verifications/rejections serialize strictly
      await tx.execute(
        sql`SELECT id FROM payment_submissions WHERE id = ${id} FOR UPDATE`
      );

      const subRows = await tx
        .select()
        .from(paymentSubmissions)
        .where(eq(paymentSubmissions.id, id))
        .limit(1);

      if (subRows.length === 0) {
        throw new TransactionDomainError(404, "Payment submission not found.");
      }

      const submission = subRows[0];

      // Concurrency / state guard
      if (submission.status === "verified") {
        throw new TransactionDomainError(
          400,
          "This payment submission is already marked as verified."
        );
      }

      if (submission.status === "rejected") {
        throw new TransactionDomainError(
          400,
          "This payment submission was already rejected. Customer must submit updated proof."
        );
      }

      // Lock related order
      await tx.execute(
        sql`SELECT id FROM orders WHERE id = ${submission.orderId} FOR UPDATE`
      );

      const orderRows = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, submission.orderId))
        .limit(1);

      if (orderRows.length === 0) {
        throw new TransactionDomainError(404, "Order not found.");
      }

      const order = orderRows[0];
      const now = Date.now();

      const submissionUpdates = {
        status: "verified" as const,
        verifiedByAdminId: auth.user.id,
        verifiedAt: now,
        verificationNote:
          note || "Verified by shop administrator against bank statement",
        updatedAt: now,
      };

      // 1. Atomically claim payment submission
      const claimedSubs = await tx
        .update(paymentSubmissions)
        .set(submissionUpdates)
        .where(
          and(
            eq(paymentSubmissions.id, id),
            notInArray(paymentSubmissions.status, ["verified", "rejected"])
          )
        )
        .returning({ id: paymentSubmissions.id });

      if (claimedSubs.length === 0) {
        throw new TransactionDomainError(
          400,
          "This payment submission was already processed concurrently."
        );
      }

      // 2. Update order payment status to paid
      // If order was pending OR cancelled (Case K post-cancellation claim verified), confirm it!
      const isCancelledReopening = order.orderStatus === "cancelled";
      const newOrderStatus =
        order.orderStatus === "pending" || isCancelledReopening
          ? "confirmed"
          : order.orderStatus;

      const orderUpdates = {
        paymentStatus: "paid" as const,
        orderStatus: newOrderStatus as any,
        updatedAt: now,
      };

      await tx
        .update(orders)
        .set(orderUpdates)
        .where(eq(orders.id, order.id));

      // 3. Record in master payments table if not already present
      const existingPay = await tx
        .select()
        .from(payments)
        .where(eq(payments.transactionReference, submission.transactionId))
        .limit(1);

      if (existingPay.length === 0) {
        const payId = `pay_${crypto.randomUUID()}`;
        const payData = {
          id: payId,
          orderId: order.id,
          paymentProvider: "upi" as const,
          transactionReference: submission.transactionId,
          amount: submission.amount,
          amountVerified: submission.amount,
          currency: "INR",
          status: "successful" as const,
          receivingAccountId: submission.receivingAccountId || null,
          receivingUpiIdSnapshot:
            submission.receivingUpiIdSnapshot || submission.upiIdUsed,
          receivingAccountNameSnapshot:
            submission.receivingAccountNameSnapshot || null,
          verifiedByAdminId: auth.user.id,
          verifiedAt: now,
          paymentMetadataJson: JSON.stringify({
            submissionId: id,
            receivingAccountId: submission.receivingAccountId || null,
            receivingUpiIdSnapshot:
              submission.receivingUpiIdSnapshot || submission.upiIdUsed,
            receivingAccountNameSnapshot:
              submission.receivingAccountNameSnapshot || null,
            verifiedByAdminId: auth.user.id,
            verifiedAt: now,
            verificationNote: note,
            isCancelledReopening,
          }),
          createdAt: now,
        };
        await tx.insert(payments).values(payData);
      }

      // 4. Record order timeline history atomically inside tx
      await recordOrderEvent({
        orderId: order.id,
        previousStatus: order.orderStatus,
        newStatus: newOrderStatus,
        previousPaymentStatus: order.paymentStatus,
        newPaymentStatus: "paid",
        changedByUserId: auth.user.id,
        actorRole: "admin",
        customerMessage: isCancelledReopening
          ? `Payment verified by shop administrator (UTR: ${submission.transactionId}). Cancelled order reopened and confirmed!`
          : `Payment of ₹${submission.amount.toFixed(
              2
            )} verified by shop owner (UTR: ${submission.transactionId}). Order confirmed!`,
        internalNote: isCancelledReopening
          ? `POST-CANCELLATION RECOVERY: Verified by admin ${auth.user.fullName}. Cancelled order reopened as Confirmed. Note: ${note}`.trim()
          : `Payment verified by admin ${auth.user.fullName}. Note: ${note}`.trim(),
        dbClient: tx,
      });

      return {
        order,
        submission,
        isCancelledReopening,
      };
    });

    const { order, submission, isCancelledReopening } = txResult;

    // 5. Audit Log
    await logAuditEvent({
      userId: auth.user.id,
      action: "verify_payment",
      entityType: "payment",
      entityId: id,
      details: {
        orderReference: order.orderReference,
        amount: submission.amount,
        transactionId: submission.transactionId,
        isCancelledReopening,
        note,
      },
    });

    // 6. Customer Notification
    try {
      const { createNotification } = await import("@/lib/notifications");
      await createNotification({
        recipientType: "customer",
        recipientId: order.customerId,
        category: "payment",
        eventType: "payment_verified",
        title: `Payment Verified (${order.orderReference})`,
        message: `Your payment of ₹${submission.amount.toFixed(2)} (UTR: ${submission.transactionId}) has been verified. Order confirmed!`,
        entityType: "order",
        entityId: order.id,
        linkUrl: `/account/orders/${order.id}`,
        priority: "high",
        deduplicationKey: `notif_payment_verified_${id}`,
      });
    } catch (notifErr) {
      console.error("Failed to dispatch payment verification notification:", redactErrorForLog(notifErr));
    }

    return NextResponse.json({
      success: true,
      message: isCancelledReopening
        ? "Payment verified. Cancelled order has been successfully reopened and confirmed for production."
        : "Payment successfully verified and order confirmed.",
    });
  } catch (error: any) {
    const mapped = mapTransactionErrorToResponse(
      error,
      "Failed to verify payment."
    );
    if (mapped) return mapped;
    console.error("Verify payment error:", redactErrorForLog(error));
    return NextResponse.json(
      { error: "Failed to verify payment." },
      { status: 500 }
    );
  }
}
