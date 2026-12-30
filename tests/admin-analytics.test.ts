import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { NextRequest } from "next/server";
import { db } from "@/db";
import {
  users,
  productCategories,
  products,
  orders,
  orderItems,
} from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import crypto from "crypto";
import * as authModule from "@/lib/auth";
import { GET as getAnalytics } from "@/app/api/admin/analytics/route";

describe("ROADMAP Index 45: /api/admin/analytics Aggregate & Revenue Accuracy", () => {
  const runId = crypto.randomUUID().slice(0, 8);
  const custId = `usr_an_cust_${runId}`;
  const adminId = `usr_an_admin_${runId}`;
  const catId = `cat_an_${runId}`;
  const prodTopId = `prod_an_top_${runId}`;
  const prodLowId = `prod_an_low_${runId}`;
  const orderIds = [
    `ord_an_paid_${runId}`,
    `ord_an_pend_${runId}`,
    `ord_an_ref_${runId}`,
    `ord_an_canc_${runId}`,
  ];

  const phoneBase = String(Math.floor(10000000 + Math.random() * 89999999));

  beforeAll(async () => {
    await db.insert(users).values([
      {
        id: custId,
        fullName: "Analytics Customer",
        email: `an-cust-${runId}@example.com`,
        phone: `9${phoneBase}1`,
        passwordHash: "hash",
        role: "customer",
      },
      {
        id: adminId,
        fullName: "Analytics Admin",
        email: `an-admin-${runId}@example.com`,
        phone: `9${phoneBase}2`,
        passwordHash: "hash",
        role: "admin",
      },
    ]);

    await db.insert(productCategories).values({
      id: catId,
      name: `Analytics Cat ${runId}`,
      slug: `an-cat-${runId}`,
    });

    await db.insert(products).values([
      {
        id: prodTopId,
        categoryId: catId,
        name: `TopSeller ${runId}`,
        slug: `top-${runId}`,
        sku: `SKU-TOP-${runId}`,
        description: "High revenue product",
        price: 50000,
        stockQuantity: 10,
        isAvailable: true,
      },
      {
        id: prodLowId,
        categoryId: catId,
        name: `LowSeller ${runId}`,
        slug: `low-${runId}`,
        sku: `SKU-LOW-${runId}`,
        description: "Lower revenue product",
        price: 100,
        stockQuantity: 10,
        isAvailable: true,
      },
    ]);

    await db.insert(orders).values([
      {
        id: orderIds[0],
        orderReference: `BS-ANP-${runId.toUpperCase()}`,
        customerId: custId,
        orderType: "shopping",
        orderStatus: "delivered",
        paymentStatus: "paid",
        paymentMethod: "upi_mock",
        deliveryType: "home_delivery",
        subtotal: 50000,
        discount: 0,
        additionalCharges: 0,
        totalAmount: 50000,
      },
      {
        id: orderIds[1],
        orderReference: `BS-ANW-${runId.toUpperCase()}`,
        customerId: custId,
        orderType: "shopping",
        orderStatus: "pending",
        paymentStatus: "unpaid",
        paymentMethod: "cash_on_collection",
        deliveryType: "store_pickup",
        subtotal: 100,
        discount: 0,
        additionalCharges: 0,
        totalAmount: 100,
      },
      {
        id: orderIds[2],
        orderReference: `BS-ANR-${runId.toUpperCase()}`,
        customerId: custId,
        orderType: "shopping",
        orderStatus: "delivered",
        paymentStatus: "refunded",
        paymentMethod: "online",
        deliveryType: "home_delivery",
        subtotal: 777,
        discount: 0,
        additionalCharges: 0,
        totalAmount: 777,
      },
      {
        id: orderIds[3],
        orderReference: `BS-ANC-${runId.toUpperCase()}`,
        customerId: custId,
        orderType: "shopping",
        orderStatus: "cancelled",
        paymentStatus: "paid",
        paymentMethod: "online",
        deliveryType: "store_pickup",
        subtotal: 99999,
        discount: 0,
        additionalCharges: 0,
        totalAmount: 99999,
      },
    ]);

    await db.insert(orderItems).values([
      {
        id: `itm_an_top_${runId}`,
        orderId: orderIds[0],
        itemType: "product",
        productId: prodTopId,
        quantity: 1,
        pageCount: 1,
        unitPriceSnapshot: 50000,
        totalPriceSnapshot: 50000,
        configurationJson: "{}",
      },
      {
        id: `itm_an_low_${runId}`,
        orderId: orderIds[1],
        itemType: "product",
        productId: prodLowId,
        quantity: 1,
        pageCount: 1,
        unitPriceSnapshot: 100,
        totalPriceSnapshot: 100,
        configurationJson: "{}",
      },
      {
        id: `itm_an_canc_${runId}`,
        orderId: orderIds[3],
        itemType: "product",
        productId: prodLowId,
        quantity: 2,
        pageCount: 1,
        unitPriceSnapshot: 49999.5,
        totalPriceSnapshot: 99999,
        configurationJson: "{}",
      },
    ]);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await db.delete(orderItems).where(inArray(orderItems.orderId, orderIds));
    await db.delete(orders).where(inArray(orders.id, orderIds));
    await db.delete(products).where(inArray(products.id, [prodTopId, prodLowId]));
    await db.delete(productCategories).where(eq(productCategories.id, catId));
    await db.delete(users).where(inArray(users.id, [custId, adminId]));
  });

  it("rejects non-admin requests with HTTP 401", async () => {
    const spy = vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: custId, email: `an-cust-${runId}@example.com`, role: "customer" },
    } as any);

    const res = await getAnalytics(
      new NextRequest("http://localhost:3000/api/admin/analytics")
    );
    spy.mockRestore();

    expect(res.status).toBe(401);
  });

  it("returns HTTP 200 with ordered topProducts and excludes cancelled/refunded from pending/settled revenue", async () => {
    const spy = vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: adminId, email: `an-admin-${runId}@example.com`, role: "admin" },
    } as any);

    const res = await getAnalytics(
      new NextRequest("http://localhost:3000/api/admin/analytics")
    );
    spy.mockRestore();

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);

    const { analytics } = body;
    expect(analytics.totalOrders).toBeGreaterThanOrEqual(4);
    expect(analytics.totalCustomers).toBeGreaterThanOrEqual(1);
    expect(analytics.totalRevenue).toBeGreaterThanOrEqual(50000);
    // Cancelled paid order (99999) must NOT inflate totalRevenue
    expect(analytics.totalRevenue).toBeLessThan(99999);
    // Refunded order (777) must NOT inflate pendingRevenue
    expect(analytics.pendingRevenue).toBeGreaterThanOrEqual(100);
    expect(analytics.pendingRevenue).toBeLessThan(777);

    expect(Array.isArray(analytics.topProducts)).toBe(true);
    expect(analytics.topProducts.length).toBeGreaterThanOrEqual(1);
    // Top product must be ordered descending by revenue (not inflated by cancelled 99999 item on prodLowId)
    expect(analytics.topProducts[0].name).toBe(`TopSeller ${runId}`);
    expect(analytics.topProducts[0].revenue).toBe(50000);
  });
});
