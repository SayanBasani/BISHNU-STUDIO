import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/db";
import { users, orders, accountAppeals } from "@/db/schema";
import { and, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthSession();
    if (!auth?.user || auth.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim();
    const statusFilter = (searchParams.get("status") || "all").toLowerCase();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      100,
      Math.max(5, parseInt(searchParams.get("limit") || "20", 10) || 20)
    );
    const offset = (page - 1) * limit;

    // Never mix admin or staff accounts into the Customer Directory
    const conditions: any[] = [eq(users.role, "customer")];

    if (statusFilter === "blocked") {
      conditions.push(eq(users.status, "blocked"));
    } else if (statusFilter === "active") {
      conditions.push(ne(users.status, "blocked"));
    }

    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(users.fullName, pattern),
          ilike(users.email, pattern),
          ilike(users.phone, pattern)
        )
      );
    }

    const whereClause = and(...conditions);

    const [totalRow, customerRows, pendingAppealsRows] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)` })
        .from(users)
        .where(whereClause),
      db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
          role: users.role,
          avatarUrl: users.avatarUrl,
          status: users.status,
          blockedAt: users.blockedAt,
          blockedReason: users.blockedReason,
          blockedCategory: users.blockedCategory,
          blockedByAdminId: users.blockedByAdminId,
          isEmailVerified: users.isEmailVerified,
          isPhoneVerified: users.isPhoneVerified,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(whereClause)
        .orderBy(desc(users.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({
          id: accountAppeals.id,
          userId: accountAppeals.userId,
        })
        .from(accountAppeals)
        .innerJoin(users, eq(accountAppeals.userId, users.id))
        .where(
          and(eq(accountAppeals.status, "submitted"), eq(users.role, "customer"))
        ),
    ]);

    const total = Number(totalRow[0]?.count || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const customerIds = customerRows.map((c) => c.id);

    const orderStatsRows =
      customerIds.length > 0
        ? await db
            .select({
              customerId: orders.customerId,
              orderCount: sql<number>`count(*)`,
              totalSpent: sql<number>`coalesce(sum(${orders.totalAmount}), 0)`,
            })
            .from(orders)
            .where(inArray(orders.customerId, customerIds))
            .groupBy(orders.customerId)
        : [];

    const orderStatsMap = new Map(
      orderStatsRows.map((r) => [
        r.customerId,
        {
          orderCount: Number(r.orderCount || 0),
          totalSpent: Math.round(Number(r.totalSpent || 0) * 100) / 100,
        },
      ])
    );

    const appealByUserId = new Map(
      pendingAppealsRows.map((a) => [a.userId, a.id])
    );

    const customersWithStats = customerRows.map((u) => {
      const stats = orderStatsMap.get(u.id);
      const pendingAppealId = appealByUserId.get(u.id) || null;
      return {
        ...u,
        orderCount: stats?.orderCount ?? 0,
        totalSpent: stats?.totalSpent ?? 0,
        hasPendingAppeal: Boolean(pendingAppealId),
        pendingAppealId,
      };
    });

    return NextResponse.json({
      success: true,
      customers: customersWithStats,
      pendingAppealsCount: pendingAppealsRows.length,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to retrieve customer accounts" },
      { status: 500 }
    );
  }
}
