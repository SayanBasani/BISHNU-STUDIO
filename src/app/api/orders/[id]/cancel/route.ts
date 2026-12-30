import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/db";
import { orders, orderItems, products } from "@/db/schema";
import { logAuditEvent } from "@/lib/audit";
import { TransactionDomainError, mapTransactionErrorToResponse } from "@/lib/tx";
import { and, eq, sql } from "drizzle-orm";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuthSession();
    if (!auth?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const isAdmin = auth.user.role === "admin" || auth.user.role === "staff";

    const { order } = await db.transaction(async (tx) => {
      // Lock order row so concurrent cancel / verify / status transitions serialize strictly
      await tx.execute(sql`SELECT id FROM orders WHERE id = ${id} FOR UPDATE`);

      const orderRows = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1);

      if (orderRows.length === 0) {
        throw new TransactionDomainError(404, "Order not found");
      }

      const targetOrder = orderRows[0];

      if (!isAdmin && targetOrder.customerId !== auth.user.id) {
        throw new TransactionDomainError(
          403,
          "Forbidden. You cannot cancel this order."
        );
      }

      // Cancellation business rule: can only cancel if still 'pending'
      if (targetOrder.orderStatus !== "pending") {
        throw new TransactionDomainError(
          400,
          `Order cannot be cancelled because it is already "${targetOrder.orderStatus.replace(/_/g, " ")}". Please contact the shop directly at 9876543210.`
        );
      }

      // Conditional status claim
      const cancelNow = Date.now();
      const cancelledRows = await tx
        .update(orders)
        .set({
          orderStatus: "cancelled",
          updatedAt: cancelNow,
        })
        .where(and(eq(orders.id, id), eq(orders.orderStatus, "pending")))
        .returning({ id: orders.id });

      if (cancelledRows.length === 0) {
        throw new TransactionDomainError(
          400,
          "Order could not be cancelled because its status changed concurrently."
        );
      }

      // Return products to inventory atomically in deterministic productId order
      const items = await tx
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, id));

      const productItems = items
        .filter(
          (item): item is typeof item & { productId: string } =>
            Boolean(item.productId) && item.quantity > 0
        )
        .sort((a, b) => a.productId.localeCompare(b.productId));

      for (const item of productItems) {
        await tx
          .update(products)
          .set({
            stockQuantity: sql`${products.stockQuantity} + ${item.quantity}`,
            updatedAt: cancelNow,
          })
          .where(eq(products.id, item.productId));
      }

      return { order: targetOrder };
    });

    await logAuditEvent({
      userId: auth.user.id,
      action: "order_cancelled",
      entityType: "order",
      entityId: id,
      details: { orderReference: order.orderReference },
    });

    // Dispatch persistent notifications
    try {
      const { createNotification } = await import("@/lib/notifications");
      // Customer notification
      await createNotification({
        recipientType: "customer",
        recipientId: order.customerId,
        category: "order",
        eventType: "order_cancelled",
        title: `Order Cancelled (${order.orderReference})`,
        message: `Order #${order.orderReference} has been cancelled successfully.`,
        entityType: "order",
        entityId: id,
        linkUrl: `/account/orders/${id}`,
        deduplicationKey: `notif_order_cancelled_${id}`,
      });

      // Admin notification
      await createNotification({
        recipientType: "admin",
        category: "order",
        eventType: "order_cancelled",
        title: `Order Cancelled (${order.orderReference})`,
        message: `Order #${order.orderReference} was cancelled by ${isAdmin ? "administrator" : "customer"}.`,
        entityType: "order",
        entityId: id,
        linkUrl: `/admin/orders/${id}`,
        priority: "high",
        deduplicationKey: `notif_admin_order_cancelled_${id}`,
      });
    } catch (notifErr) {
      console.error("Failed to dispatch order cancellation notifications:", notifErr);
    }

    return NextResponse.json({
      success: true,
      message: "Order has been cancelled successfully.",
    });
  } catch (error) {
    const mapped = mapTransactionErrorToResponse(error, "Failed to cancel order");
    if (mapped) return mapped;
    return NextResponse.json(
      { error: "Failed to cancel order" },
      { status: 500 }
    );
  }
}
