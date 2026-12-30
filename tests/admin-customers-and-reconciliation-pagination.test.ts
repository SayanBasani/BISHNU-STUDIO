import { describe, it, expect, beforeAll, vi } from "vitest";
import { NextRequest } from "next/server";
import crypto from "crypto";
import { db } from "@/db";
import { users, shopUpiAccounts } from "@/db/schema";
import * as authModule from "@/lib/auth";
import { GET as getCustomers } from "@/app/api/admin/customers/route";
import { GET as getReconciliation } from "@/app/api/admin/payments/reconciliation/route";

describe("Admin Customers & Reconciliation Filtering/Pagination (Index 50)", () => {
  const adminId = `adm_idx50_${crypto.randomUUID()}`;
  const customerPrefix = `cust50_${Date.now()}`;

  beforeAll(async () => {
    await db.insert(users).values({
      id: adminId,
      fullName: "Index50 QA Admin",
      email: `admin50_${Date.now()}@example.com`,
      phone: `991${Math.floor(1000000 + Math.random() * 8999999)}`,
      passwordHash: "hash",
      role: "admin",
      status: "active",
      createdAt: Date.now(),
    });

    // Seed 7 customers with unique search prefix
    for (let i = 0; i < 7; i++) {
      await db.insert(users).values({
        id: `${customerPrefix}_${i}`,
        fullName: `${customerPrefix} User ${i}`,
        email: `${customerPrefix}_${i}@example.com`,
        phone: `982${String(1000000 + i + Math.floor(Math.random() * 8000000)).slice(0, 7)}`,
        passwordHash: "hash",
        role: "customer",
        status: i === 6 ? "blocked" : "active",
        createdAt: Date.now() + i,
      });
    }

    // Seed 12 UPI accounts so account pagination (>10) exercises cleanly
    for (let i = 0; i < 12; i++) {
      await db.insert(shopUpiAccounts).values({
        id: `acc50_${Date.now()}_${i}`,
        upiId: `merch50.${i}@icici`,
        accountDisplayName: `Merchant 50 #${i}`,
        merchantName: "Test Store",
        qrMode: "generated_upi_id",
        isActive: false,
        createdAt: Date.now() - 100000 - i * 1000,
        updatedAt: Date.now(),
      });
    }
  });

  it("excludes admin accounts and paginates GET /api/admin/customers", async () => {
    vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: adminId, email: "admin50@example.com", role: "admin", fullName: "Admin" } as any,
      session: { id: "s1" } as any,
    });

    const req = new NextRequest(
      `http://localhost:3000/api/admin/customers?search=${customerPrefix}&page=1&limit=5`
    );
    const res = await getCustomers(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.success).toBe(true);
    expect(data.customers.length).toBe(5);
    expect(data.pagination.total).toBe(7);
    expect(data.pagination.totalPages).toBe(2);
    expect(data.customers.every((c: any) => c.role === "customer")).toBe(true);

    // Explicitly verify admin is never returned even if unfiltered or matching fullName
    const adminCheckReq = new NextRequest(
      `http://localhost:3000/api/admin/customers?search=Index50`
    );
    const adminCheckRes = await getCustomers(adminCheckReq);
    const adminCheckData = await adminCheckRes.json();
    expect(adminCheckData.customers.length).toBe(0);
  });

  it("paginates receiving accounts in GET /api/admin/payments/reconciliation", async () => {
    vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: adminId, email: "admin50@example.com", role: "admin", fullName: "Admin" } as any,
      session: { id: "s1" } as any,
    });

    const req = new NextRequest(
      "http://localhost:3000/api/admin/payments/reconciliation?accountPage=1&accountLimit=10"
    );
    const res = await getReconciliation(req);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.success).toBe(true);
    expect(data.accounts.length).toBeLessThanOrEqual(10);
    expect(data.accountsPagination).toBeDefined();
    expect(data.accountsPagination.total).toBeGreaterThanOrEqual(12);
    expect(data.accountsPagination.totalPages).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(data.accountOptions)).toBe(true);
    expect(data.accountOptions.length).toBeLessThanOrEqual(50);
  });
});
