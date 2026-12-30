import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { NextRequest } from "next/server";
import { db } from "@/db";
import {
  users,
  productCategories,
  products,
  orders,
  orderItems,
  paymentSubmissions,
  payments,
  orderStatusHistory,
  orderReturns,
  orderReturnItems,
  notifications,
  auditLogs,
} from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import crypto from "crypto";
import * as authModule from "@/lib/auth";
import { getShopSettings, updateShopSettings } from "@/lib/settings";

import { POST as createOrderHandler } from "@/app/api/orders/route";
import { POST as cancelOrderHandler } from "@/app/api/orders/[id]/cancel/route";
import { POST as verifyPaymentHandler } from "@/app/api/admin/payments/[id]/verify/route";
import { PATCH as patchReturnHandler } from "@/app/api/returns/[id]/route";
import { POST as deductStockHandler } from "@/app/api/admin/orders/[id]/items/[itemId]/deduct-stock/route";
import { PATCH as adjustInventoryHandler } from "@/app/api/admin/inventory/route";

function makeJsonReq(url: string, method: string, body?: any): NextRequest {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

describe("ROADMAP Index 05: Real PostgreSQL ACID Transactions & Concurrency Guards", () => {
  const runSuffix = crypto.randomUUID().slice(0, 8);
  const phoneNumSuffix = String(Math.floor(100000000 + Math.random() * 899999999));
  const customerPhone = `9${phoneNumSuffix.slice(0, 8)}1`;
  const adminPhone = `9${phoneNumSuffix.slice(0, 8)}2`;
  const customerId = `usr_tx_cust_${runSuffix}`;
  const adminId = `usr_tx_admin_${runSuffix}`;
  const categoryId = `cat_tx_${runSuffix}`;

  const createdProductIds: string[] = [];
  const createdOrderIds: string[] = [];
  const createdReturnIds: string[] = [];

  let priorIsOpen: boolean | undefined;

  const customerSession = {
    user: {
      id: customerId,
      fullName: "Concurrency Test Customer",
      email: `tx-cust-${runSuffix}@example.com`,
      phone: customerPhone,
      role: "customer" as const,
      isBlocked: false,
      blockedReason: null,
      isEmailVerified: true,
      isPhoneVerified: true,
    },
    sessionId: `sess_cust_${runSuffix}`,
    expiresAt: Date.now() + 3600_000,
  };

  const adminSession = {
    user: {
      id: adminId,
      fullName: "Concurrency Test Admin",
      email: `tx-admin-${runSuffix}@example.com`,
      phone: adminPhone,
      role: "admin" as const,
      isBlocked: false,
      blockedReason: null,
      isEmailVerified: true,
      isPhoneVerified: true,
    },
    sessionId: `sess_admin_${runSuffix}`,
    expiresAt: Date.now() + 3600_000,
  };

  beforeAll(async () => {
    const settings = await getShopSettings();
    priorIsOpen = settings.isOpen;
    if (settings.isOpen === false) {
      await updateShopSettings({ isOpen: true });
    }

    await db.insert(users).values([
      {
        id: customerId,
        fullName: customerSession.user.fullName,
        email: customerSession.user.email,
        phone: customerSession.user.phone,
        passwordHash: "test_hash_only",
        role: "customer",
        isEmailVerified: true,
        isPhoneVerified: true,
      },
      {
        id: adminId,
        fullName: adminSession.user.fullName,
        email: adminSession.user.email,
        phone: adminSession.user.phone,
        passwordHash: "test_hash_only",
        role: "admin",
        isEmailVerified: true,
        isPhoneVerified: true,
      },
    ]);

    await db.insert(productCategories).values({
      id: categoryId,
      name: `TX Test Category ${runSuffix}`,
      slug: `tx-cat-${runSuffix}`,
    });
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    if (priorIsOpen === false) {
      await updateShopSettings({ isOpen: false });
    }

    if (createdReturnIds.length > 0) {
      await db
        .delete(orderReturnItems)
        .where(inArray(orderReturnItems.returnId, createdReturnIds));
      await db
        .delete(orderReturns)
        .where(inArray(orderReturns.id, createdReturnIds));
    }

    if (createdOrderIds.length > 0) {
      await db
        .delete(orderStatusHistory)
        .where(inArray(orderStatusHistory.orderId, createdOrderIds));
      await db
        .delete(paymentSubmissions)
        .where(inArray(paymentSubmissions.orderId, createdOrderIds));
      await db
        .delete(payments)
        .where(inArray(payments.orderId, createdOrderIds));
      await db
        .delete(orderItems)
        .where(inArray(orderItems.orderId, createdOrderIds));
      await db.delete(orders).where(inArray(orders.id, createdOrderIds));
    }

    await db
      .delete(notifications)
      .where(eq(notifications.recipientId, customerId));
    await db.delete(auditLogs).where(inArray(auditLogs.userId, [customerId, adminId]));

    if (createdProductIds.length > 0) {
      await db.delete(products).where(inArray(products.id, createdProductIds));
    }
    await db
      .delete(productCategories)
      .where(eq(productCategories.id, categoryId));
    await db.delete(users).where(inArray(users.id, [customerId, adminId]));
  });

  it("1. Prevents concurrent overselling via Promise.all on POST /api/orders for the last 1 unit", async () => {
    const prodId = `prod_last1_${runSuffix}`;
    createdProductIds.push(prodId);

    await db.insert(products).values({
      id: prodId,
      categoryId,
      name: "Last One Pen",
      slug: `last-one-${runSuffix}`,
      sku: `SKU-LAST1-${runSuffix}`,
      description: "Single unit concurrency test item",
      price: 100,
      stockQuantity: 1,
      isAvailable: true,
    });

    const authSpy = vi
      .spyOn(authModule, "getAuthSession")
      .mockResolvedValue(customerSession as any);

    const payload = {
      items: [
        {
          itemType: "product",
          productId: prodId,
          quantity: 1,
          configuration: {},
        },
      ],
      deliveryType: "store_pickup",
      paymentMethod: "cash_on_collection",
    };

    const [resA, resB] = await Promise.all([
      createOrderHandler(makeJsonReq("http://localhost/api/orders", "POST", payload)),
      createOrderHandler(makeJsonReq("http://localhost/api/orders", "POST", payload)),
    ]);

    authSpy.mockRestore();

    const bodyA = await resA.json();
    const bodyB = await resB.json();

    if (bodyA.orderId) createdOrderIds.push(bodyA.orderId);
    if (bodyB.orderId) createdOrderIds.push(bodyB.orderId);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 400]);

    const failedBody = resA.status === 400 ? bodyA : bodyB;
    expect(failedBody.error).toMatch(/insufficient|stock/i);

    const [updatedProd] = await db
      .select()
      .from(products)
      .where(eq(products.id, prodId));
    expect(updatedProd.stockQuantity).toBe(0);

    const createdItemOrders = await db
      .select({ orderId: orderItems.orderId })
      .from(orderItems)
      .where(eq(orderItems.productId, prodId));
    expect(createdItemOrders).toHaveLength(1);
  });

  it("2. Rolls back earlier stock decrements completely when a subsequent item in POST /api/orders fails stock check", async () => {
    const prodA = `prod_rb_a_${runSuffix}`;
    const prodB = `prod_rb_b_${runSuffix}`;
    createdProductIds.push(prodA, prodB);

    await db.insert(products).values([
      {
        id: prodA,
        categoryId,
        name: "Rollback Item A",
        slug: `rb-a-${runSuffix}`,
        sku: `SKU-RBA-${runSuffix}`,
        description: "Plenty stock item",
        price: 150,
        stockQuantity: 5,
        isAvailable: true,
      },
      {
        id: prodB,
        categoryId,
        name: "Rollback Item B",
        slug: `rb-b-${runSuffix}`,
        sku: `SKU-RBB-${runSuffix}`,
        description: "Insufficient stock item",
        price: 200,
        stockQuantity: 1,
        isAvailable: true,
      },
    ]);

    const authSpy = vi
      .spyOn(authModule, "getAuthSession")
      .mockResolvedValue(customerSession as any);

    const res = await createOrderHandler(
      makeJsonReq("http://localhost/api/orders", "POST", {
        items: [
          { itemType: "product", productId: prodA, quantity: 2, configuration: {} },
          { itemType: "product", productId: prodB, quantity: 3, configuration: {} },
        ],
        deliveryType: "store_pickup",
        paymentMethod: "cash_on_collection",
      })
    );

    authSpy.mockRestore();

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/insufficient|stock/i);

    const [rowA] = await db.select().from(products).where(eq(products.id, prodA));
    const [rowB] = await db.select().from(products).where(eq(products.id, prodB));
    expect(rowA.stockQuantity).toBe(5);
    expect(rowB.stockQuantity).toBe(1);

    const orphanItems = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.productId, [prodA, prodB]));
    expect(orphanItems).toHaveLength(0);
  });

  it("3. Prevents duplicate payment verification rows via concurrent POST /api/admin/payments/[id]/verify", async () => {
    const orderId = `ord_payv_${runSuffix}`;
    const subId = `pay_sub_${runSuffix}`;
    const utr = `UTRCONC${runSuffix.toUpperCase()}`;
    createdOrderIds.push(orderId);

    await db.insert(orders).values({
      id: orderId,
      orderReference: `BS-PAY-${runSuffix.toUpperCase()}`,
      customerId,
      orderType: "shopping",
      orderStatus: "pending",
      paymentStatus: "unpaid",
      paymentMethod: "upi_mock",
      deliveryType: "store_pickup",
      subtotal: 250,
      discount: 0,
      additionalCharges: 0,
      totalAmount: 250,
    });

    await db.insert(paymentSubmissions).values({
      id: subId,
      orderId,
      customerId,
      amount: 250,
      paymentMethod: "upi",
      upiIdUsed: "bishnu@icici",
      transactionId: utr,
      status: "pending_verification",
    });

    const authSpy = vi
      .spyOn(authModule, "getAuthSession")
      .mockResolvedValue(adminSession as any);

    const [res1, res2] = await Promise.all([
      verifyPaymentHandler(
        makeJsonReq(`http://localhost/api/admin/payments/${subId}/verify`, "POST", {
          verificationNote: "Admin 1 verified",
        }),
        { params: Promise.resolve({ id: subId }) }
      ),
      verifyPaymentHandler(
        makeJsonReq(`http://localhost/api/admin/payments/${subId}/verify`, "POST", {
          verificationNote: "Admin 2 verified",
        }),
        { params: Promise.resolve({ id: subId }) }
      ),
    ]);

    authSpy.mockRestore();

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 400]);

    const payRows = await db
      .select()
      .from(payments)
      .where(eq(payments.orderId, orderId));
    expect(payRows).toHaveLength(1);

    const [subRow] = await db
      .select()
      .from(paymentSubmissions)
      .where(eq(paymentSubmissions.id, subId));
    expect(subRow.status).toBe("verified");

    const historyRows = await db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, orderId));
    expect(historyRows).toHaveLength(1);
  });

  it("4. Prevents double stock restoration via concurrent POST /api/orders/[id]/cancel", async () => {
    const prodId = `prod_cancel_${runSuffix}`;
    const orderId = `ord_cancel_${runSuffix}`;
    const itemId = `itm_cancel_${runSuffix}`;
    createdProductIds.push(prodId);
    createdOrderIds.push(orderId);

    await db.insert(products).values({
      id: prodId,
      categoryId,
      name: "Cancel Restock Product",
      slug: `cancel-prod-${runSuffix}`,
      sku: `SKU-CAN-${runSuffix}`,
      description: "Double cancel test",
      price: 100,
      stockQuantity: 10,
      isAvailable: true,
    });

    await db.insert(orders).values({
      id: orderId,
      orderReference: `BS-CAN-${runSuffix.toUpperCase()}`,
      customerId,
      orderType: "shopping",
      orderStatus: "pending",
      paymentStatus: "unpaid",
      paymentMethod: "cash_on_collection",
      deliveryType: "store_pickup",
      subtotal: 300,
      discount: 0,
      additionalCharges: 0,
      totalAmount: 300,
    });

    await db.insert(orderItems).values({
      id: itemId,
      orderId,
      itemType: "product",
      productId: prodId,
      quantity: 3,
      pageCount: 1,
      unitPriceSnapshot: 100,
      totalPriceSnapshot: 300,
      configurationJson: JSON.stringify({ stockDeductionStatus: "deducted_at_checkout" }),
    });

    const authSpy = vi
      .spyOn(authModule, "getAuthSession")
      .mockResolvedValue(customerSession as any);

    const [res1, res2] = await Promise.all([
      cancelOrderHandler(
        makeJsonReq(`http://localhost/api/orders/${orderId}/cancel`, "POST"),
        { params: Promise.resolve({ id: orderId }) }
      ),
      cancelOrderHandler(
        makeJsonReq(`http://localhost/api/orders/${orderId}/cancel`, "POST"),
        { params: Promise.resolve({ id: orderId }) }
      ),
    ]);

    authSpy.mockRestore();

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 400]);

    const [prodRow] = await db
      .select()
      .from(products)
      .where(eq(products.id, prodId));
    expect(prodRow.stockQuantity).toBe(13);
  });

  it("5. Prevents double refund payout and double restocking via concurrent PATCH /api/returns/[id]", async () => {
    const prodId = `prod_ret_${runSuffix}`;
    const orderId = `ord_ret_${runSuffix}`;
    const itemId = `itm_ret_${runSuffix}`;
    const retId = `ret_conc_${runSuffix}`;
    createdProductIds.push(prodId);
    createdOrderIds.push(orderId);
    createdReturnIds.push(retId);

    await db.insert(products).values({
      id: prodId,
      categoryId,
      name: "Return Concurrency Item",
      slug: `ret-conc-${runSuffix}`,
      sku: `SKU-RETC-${runSuffix}`,
      description: "Return payout lock item",
      price: 100,
      stockQuantity: 20,
      isAvailable: true,
    });

    await db.insert(orders).values({
      id: orderId,
      orderReference: `BS-RETC-${runSuffix.toUpperCase()}`,
      customerId,
      orderType: "shopping",
      orderStatus: "delivered",
      paymentStatus: "paid",
      paymentMethod: "online",
      deliveryType: "home_delivery",
      fulfillmentStatus: "delivered",
      subtotal: 400,
      discount: 0,
      additionalCharges: 0,
      totalAmount: 400,
    });

    await db.insert(orderItems).values({
      id: itemId,
      orderId,
      itemType: "product",
      productId: prodId,
      quantity: 4,
      pageCount: 1,
      unitPriceSnapshot: 100,
      totalPriceSnapshot: 400,
      configurationJson: "{}",
    });

    await db.insert(orderReturns).values({
      id: retId,
      returnReference: `RET-CONC-${runSuffix.toUpperCase()}`,
      orderId,
      customerId,
      status: "inspection_passed",
      reason: "damaged_item",
      customerDescription: "Damaged on arrival",
      requestedResolution: "refund",
      refundAmount: 400,
      refundStatus: "payout_initiated",
      refundMethod: "upi",
      restocked: false,
    });

    await db.insert(orderReturnItems).values({
      id: `reti_conc_${runSuffix}`,
      returnId: retId,
      orderItemId: itemId,
      productId: prodId,
      quantity: 4,
      unitPriceSnapshot: 100,
      totalPriceSnapshot: 400,
    });

    const authSpy = vi
      .spyOn(authModule, "getAuthSession")
      .mockResolvedValue(adminSession as any);

    const payload = {
      action: "confirm_payout_completed",
      refundAmount: 400,
      refundMethod: "upi",
      refundTransactionReference: `UTRRET${runSuffix.toUpperCase()}`,
      refundProofUrl: "/uploads/test-proof.png",
      confirmationChecked: true,
      restockInventory: true,
    };

    const [res1, res2] = await Promise.all([
      patchReturnHandler(
        makeJsonReq(`http://localhost/api/returns/${retId}`, "PATCH", payload),
        { params: Promise.resolve({ id: retId }) }
      ),
      patchReturnHandler(
        makeJsonReq(`http://localhost/api/returns/${retId}`, "PATCH", payload),
        { params: Promise.resolve({ id: retId }) }
      ),
    ]);

    authSpy.mockRestore();

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 400]);

    const [prodRow] = await db
      .select()
      .from(products)
      .where(eq(products.id, prodId));
    expect(prodRow.stockQuantity).toBe(24);

    const [retRow] = await db
      .select()
      .from(orderReturns)
      .where(eq(orderReturns.id, retId));
    expect(retRow.refundStatus).toBe("paid");
    expect(retRow.restocked).toBe(true);

    const [ordRow] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId));
    expect(ordRow.paymentStatus).toBe("refunded");
  });

  it("6. Prevents double manual stock deduction via concurrent POST /api/admin/orders/[id]/items/[itemId]/deduct-stock", async () => {
    const prodId = `prod_man_${runSuffix}`;
    const orderId = `ord_man_${runSuffix}`;
    const itemId = `itm_man_${runSuffix}`;
    createdProductIds.push(prodId);
    createdOrderIds.push(orderId);

    await db.insert(products).values({
      id: prodId,
      categoryId,
      name: "Manual Deduct Item",
      slug: `man-ded-${runSuffix}`,
      sku: `SKU-MAN-${runSuffix}`,
      description: "Manual deduct test",
      price: 50,
      stockQuantity: 4,
      isAvailable: true,
    });

    await db.insert(orders).values({
      id: orderId,
      orderReference: `BS-MAN-${runSuffix.toUpperCase()}`,
      customerId,
      orderType: "shopping",
      orderStatus: "confirmed",
      paymentStatus: "paid",
      paymentMethod: "upi_mock",
      deliveryType: "store_pickup",
      subtotal: 150,
      discount: 0,
      additionalCharges: 0,
      totalAmount: 150,
    });

    await db.insert(orderItems).values({
      id: itemId,
      orderId,
      itemType: "product",
      productId: prodId,
      quantity: 3,
      pageCount: 1,
      unitPriceSnapshot: 50,
      totalPriceSnapshot: 150,
      configurationJson: JSON.stringify({}),
    });

    const authSpy = vi
      .spyOn(authModule, "getAuthSession")
      .mockResolvedValue(adminSession as any);

    const [res1, res2] = await Promise.all([
      deductStockHandler(
        makeJsonReq(
          `http://localhost/api/admin/orders/${orderId}/items/${itemId}/deduct-stock`,
          "POST"
        ),
        { params: Promise.resolve({ id: orderId, itemId }) }
      ),
      deductStockHandler(
        makeJsonReq(
          `http://localhost/api/admin/orders/${orderId}/items/${itemId}/deduct-stock`,
          "POST"
        ),
        { params: Promise.resolve({ id: orderId, itemId }) }
      ),
    ]);

    authSpy.mockRestore();

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);

    const b1 = await res1.json();
    const b2 = await res2.json();
    const alreadyDeductedCount = [b1.alreadyDeducted === true, b2.alreadyDeducted === true].filter(Boolean).length;
    expect(alreadyDeductedCount).toBe(1);

    const [prodRow] = await db
      .select()
      .from(products)
      .where(eq(products.id, prodId));
    expect(prodRow.stockQuantity).toBe(1);
  });

  it("7. Preserves exact stock under concurrent delta adjustments via PATCH /api/admin/inventory", async () => {
    const prodId = `prod_inv_${runSuffix}`;
    createdProductIds.push(prodId);

    await db.insert(products).values({
      id: prodId,
      categoryId,
      name: "Inventory Delta Item",
      slug: `inv-delta-${runSuffix}`,
      sku: `SKU-INV-${runSuffix}`,
      description: "Delta lock item",
      price: 80,
      stockQuantity: 10,
      isAvailable: true,
    });

    const authSpy = vi
      .spyOn(authModule, "getAuthSession")
      .mockResolvedValue(adminSession as any);

    const [res1, res2] = await Promise.all([
      adjustInventoryHandler(
        makeJsonReq("http://localhost/api/admin/inventory", "PATCH", {
          productId: prodId,
          delta: 5,
        })
      ),
      adjustInventoryHandler(
        makeJsonReq("http://localhost/api/admin/inventory", "PATCH", {
          productId: prodId,
          delta: -3,
        })
      ),
    ]);

    authSpy.mockRestore();

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);

    const [prodRow] = await db
      .select()
      .from(products)
      .where(eq(products.id, prodId));
    expect(prodRow.stockQuantity).toBe(12);
  });
});
