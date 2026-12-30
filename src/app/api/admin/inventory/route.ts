import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/db";
import { products, productCategories } from "@/db/schema";
import { logAuditEvent } from "@/lib/audit";
import { TransactionDomainError, mapTransactionErrorToResponse } from "@/lib/tx";
import { eq, desc, asc, sql } from "drizzle-orm";
import { z } from "zod";

export const dynamic = "force-dynamic";

const updateStockSchema = z.object({
  productId: z.string(),
  stockQuantity: z.number().int().min(0).optional(),
  delta: z.number().int().optional(),
  isAvailable: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthSession();
    if (!auth?.user || auth.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rows = await db
      .select({
        id: products.id,
        name: products.name,
        sku: products.sku,
        price: products.price,
        discountedPrice: products.discountedPrice,
        stockQuantity: products.stockQuantity,
        isAvailable: products.isAvailable,
        categoryId: products.categoryId,
        categoryName: productCategories.name,
        updatedAt: products.updatedAt,
      })
      .from(products)
      .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
      .orderBy(asc(products.stockQuantity));

    return NextResponse.json({ products: rows });
  } catch (error: any) {
    console.error("Inventory fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch inventory stock." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await getAuthSession();
    if (!auth?.user || auth.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validation = updateStockSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const { productId, stockQuantity, delta, isAvailable } = validation.data;

    const { prod, newStock } = await db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT id FROM products WHERE id = ${productId} FOR UPDATE`
      );

      const existing = await tx
        .select()
        .from(products)
        .where(eq(products.id, productId))
        .limit(1);

      if (existing.length === 0) {
        throw new TransactionDomainError(404, "Product not found");
      }

      const targetProd = existing[0];
      const computedNextStock =
        stockQuantity !== undefined
          ? stockQuantity
          : delta !== undefined
          ? Math.max(0, targetProd.stockQuantity + delta)
          : targetProd.stockQuantity;

      const stockValue =
        stockQuantity !== undefined
          ? stockQuantity
          : delta !== undefined
          ? sql`GREATEST(0, ${products.stockQuantity} + ${delta})`
          : targetProd.stockQuantity;

      const updates: Record<string, any> = {
        stockQuantity: stockValue,
        updatedAt: Date.now(),
      };

      if (isAvailable !== undefined) {
        updates.isAvailable = isAvailable;
      } else {
        // Auto-toggle available if stock depleted or replenished
        if (computedNextStock === 0) updates.isAvailable = false;
        else if (computedNextStock > 0 && !targetProd.isAvailable)
          updates.isAvailable = true;
      }

      const updatedRows = await tx
        .update(products)
        .set(updates)
        .where(eq(products.id, productId))
        .returning({ stockQuantity: products.stockQuantity });

      return {
        prod: targetProd,
        newStock: updatedRows[0]?.stockQuantity ?? computedNextStock,
      };
    });

    await logAuditEvent({
      userId: auth.user.id,
      action: "adjust_stock",
      entityType: "product",
      entityId: productId,
      details: {
        productName: prod.name,
        previousStock: prod.stockQuantity,
        newStock,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Stock updated successfully",
      newStock,
    });
  } catch (error: any) {
    const mapped = mapTransactionErrorToResponse(
      error,
      "Failed to update stock."
    );
    if (mapped) return mapped;
    console.error("Stock update error:", error);
    return NextResponse.json(
      { error: "Failed to update stock." },
      { status: 500 }
    );
  }
}
