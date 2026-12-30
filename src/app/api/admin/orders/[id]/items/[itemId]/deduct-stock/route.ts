import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/db";
import { orders, orderItems, products } from "@/db/schema";
import { logAuditEvent } from "@/lib/audit";
import { recordOrderEvent } from "@/lib/order-timeline";
import { TransactionDomainError, mapTransactionErrorToResponse } from "@/lib/tx";
import { safeApiError } from "@/lib/errors";
import { eq, and, sql } from "drizzle-orm";
import { createRequestTimer } from "@/lib/perf";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  const { id: orderId, itemId } = await params;
  const timer = createRequestTimer(
    req,
    `/api/admin/orders/${orderId}/items/${itemId}/deduct-stock`
  );

  try {
    // 1. Authenticate & Authorize Administrator
    const auth = await getAuthSession();
    if (!auth?.user) {
      return timer.finish(
        NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      );
    }

    const isAdmin = auth.user.role === "admin" || auth.user.role === "staff";
    if (!isAdmin) {
      return timer.finish(
        NextResponse.json(
          { error: "Forbidden. Admin privileges required." },
          { status: 403 }
        )
      );
    }

    // 2-11. Atomic transaction with FOR UPDATE row locks & conditional stock guard
    const txResult = await timer.measure("database.deduct_stock.tx", () =>
      db.transaction(async (tx) => {
        // Lock item row first so concurrent manual deductions serialize strictly
        await tx.execute(
          sql`SELECT id FROM order_items WHERE id = ${itemId} AND order_id = ${orderId} FOR UPDATE`
        );

        const orderRows = await tx
          .select()
          .from(orders)
          .where(eq(orders.id, orderId))
          .limit(1);

        if (orderRows.length === 0) {
          throw new TransactionDomainError(404, "Order not found");
        }
        const order = orderRows[0];

        const itemRows = await tx
          .select()
          .from(orderItems)
          .where(and(eq(orderItems.id, itemId), eq(orderItems.orderId, orderId)))
          .limit(1);

        if (itemRows.length === 0) {
          throw new TransactionDomainError(404, "Order item not found");
        }
        const item = itemRows[0];

        // 4. Reject Non-Inventory Services (PVC, documents, lamination, photo prints)
        if (item.itemType !== "product" || !item.productId) {
          throw new TransactionDomainError(
            400,
            `Item of type '${item.itemType}' is a print service and does not track inventory.`
          );
        }

        let config: Record<string, any> = {};
        try {
          config = JSON.parse(item.configurationJson || "{}");
        } catch {}

        // 5. Mandatory Idempotency Guard: Prevent double deductions
        if (
          config.stockDeductionStatus === "deducted" ||
          config.stockDeductionStatus === "deducted_at_checkout"
        ) {
          const prodRows = await tx
            .select({ stockQuantity: products.stockQuantity })
            .from(products)
            .where(eq(products.id, item.productId))
            .limit(1);

          return {
            alreadyDeducted: true as const,
            stockDeductionStatus: config.stockDeductionStatus,
            currentStock: prodRows[0]?.stockQuantity ?? null,
          };
        }

        // 6. Lock Catalog Product & Authoritative Stock Check
        await tx.execute(
          sql`SELECT id FROM products WHERE id = ${item.productId} FOR UPDATE`
        );

        const prodRows = await tx
          .select()
          .from(products)
          .where(eq(products.id, item.productId))
          .limit(1);

        if (prodRows.length === 0) {
          throw new TransactionDomainError(
            404,
            "Catalog product not found or has been deleted. Cannot deduct inventory for historical snapshot."
          );
        }

        const product = prodRows[0];
        const requestedQty = Math.max(1, item.quantity || 1);

        // 7. Check Available Quantity & Reject Insufficient Stock
        if (product.stockQuantity < requestedQty) {
          throw new TransactionDomainError(
            400,
            `Insufficient stock for '${product.name}'. Available: ${product.stockQuantity}, Ordered: ${requestedQty}.`,
            {
              availableStock: product.stockQuantity,
              requestedQuantity: requestedQty,
            }
          );
        }

        // 8. Apply Atomic Conditional Stock Deduction
        const now = Date.now();
        const updatedProducts = await tx
          .update(products)
          .set({
            stockQuantity: sql`${products.stockQuantity} - ${requestedQty}`,
            updatedAt: now,
          })
          .where(
            and(
              eq(products.id, product.id),
              sql`${products.stockQuantity} >= ${requestedQty}`
            )
          )
          .returning({ stockQuantity: products.stockQuantity });

        if (updatedProducts.length === 0) {
          throw new TransactionDomainError(
            400,
            `Insufficient stock for '${product.name}'. Available: ${product.stockQuantity}, Ordered: ${requestedQty}.`,
            {
              availableStock: product.stockQuantity,
              requestedQuantity: requestedQty,
            }
          );
        }

        const newStock = updatedProducts[0].stockQuantity;

        // 9. Update Order Item Configuration with durable deduction status
        config.stockDeductionStatus = "deducted";
        config.stockDeductedAt = now;
        config.stockDeductedByAdminId = auth.user.id;
        config.stockDeductedQuantity = requestedQty;

        await tx
          .update(orderItems)
          .set({ configurationJson: JSON.stringify(config) })
          .where(eq(orderItems.id, item.id));

        // 11. Record Order Timeline Event atomically inside tx
        await recordOrderEvent({
          orderId,
          newStatus: order.orderStatus,
          changedByUserId: auth.user.id,
          actorRole: "admin",
          internalNote: `Manual stock deduction: ${requestedQty} unit(s) of '${product.name}' (SKU: ${product.sku}) deducted from inventory by admin ${auth.user.fullName || auth.user.email}. Stock adjusted from ${product.stockQuantity} to ${newStock}.`,
          dbClient: tx,
        });

        return {
          alreadyDeducted: false as const,
          order,
          item,
          product,
          requestedQty,
          newStock,
        };
      })
    );

    if (txResult.alreadyDeducted) {
      return timer.finish(
        NextResponse.json({
          success: true,
          message: "Stock already deducted for this item.",
          alreadyDeducted: true,
          stockDeductionStatus: txResult.stockDeductionStatus,
          currentStock: txResult.currentStock,
        })
      );
    }

    const { order, item, product, requestedQty, newStock } = txResult;

    // 10. Audit Logging after commit
    await logAuditEvent({
      userId: auth.user.id,
      action: "inventory_manual_deduction",
      entityType: "product",
      entityId: product.id,
      details: {
        orderId,
        orderReference: order.orderReference,
        orderItemId: item.id,
        productName: product.name,
        sku: product.sku,
        previousStock: product.stockQuantity,
        deductedQuantity: requestedQty,
        newStock,
      },
    });

    return timer.finish(
      NextResponse.json({
        success: true,
        message: `Successfully deducted ${requestedQty} unit(s) from stock.`,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        previousStock: product.stockQuantity,
        deductedQuantity: requestedQty,
        updatedStock: newStock,
        stockDeductionStatus: "deducted",
      })
    );
  } catch (error: any) {
    const mapped = mapTransactionErrorToResponse(
      error,
      "Failed to deduct inventory."
    );
    if (mapped) return timer.finish(mapped);
    return timer.finish(
      safeApiError(error, "Failed to deduct inventory.", {
        context: "Admin Manual Stock Deduction",
      })
    );
  }
}
