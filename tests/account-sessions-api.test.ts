import { describe, it, expect, beforeAll, vi } from "vitest";
import { NextRequest } from "next/server";
import crypto from "crypto";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import * as authModule from "@/lib/auth";
import { GET as getSessions, DELETE as deleteSession } from "@/app/api/account/sessions/route";

describe("Customer Active Sessions API (Index 53)", () => {
  const userA = `usr_sessA_${crypto.randomUUID()}`;
  const userB = `usr_sessB_${crypto.randomUUID()}`;
  const sessA1 = `sess_a1_${crypto.randomUUID()}`;
  const sessA2 = `sess_a2_${crypto.randomUUID()}`;
  const sessB1 = `sess_b1_${crypto.randomUUID()}`;

  beforeAll(async () => {
    const now = Date.now();
    const exp = now + 86_400_000;
    await db.insert(users).values([
      {
        id: userA,
        fullName: "User A",
        email: `usera_${now}@example.com`,
        phone: `961${Math.floor(1000000 + Math.random() * 8999999)}`,
        passwordHash: "hash",
        role: "customer",
        status: "active",
        createdAt: now,
      },
      {
        id: userB,
        fullName: "User B",
        email: `userb_${now}@example.com`,
        phone: `962${Math.floor(1000000 + Math.random() * 8999999)}`,
        passwordHash: "hash",
        role: "customer",
        status: "active",
        createdAt: now,
      },
    ]);

    await db.insert(sessions).values([
      {
        id: sessA1,
        userId: userA,
        sessionToken: authModule.hashToken(`raw_a1_${now}`),
        userAgent: "Chrome Desktop",
        ipAddress: "127.0.0.1",
        expiresAt: exp,
        lastActiveAt: now,
        createdAt: now,
      },
      {
        id: sessA2,
        userId: userA,
        sessionToken: authModule.hashToken(`raw_a2_${now}`),
        userAgent: "Mobile Safari",
        ipAddress: "127.0.0.2",
        expiresAt: exp,
        lastActiveAt: now - 5000,
        createdAt: now - 5000,
      },
      {
        id: sessB1,
        userId: userB,
        sessionToken: authModule.hashToken(`raw_b1_${now}`),
        userAgent: "Firefox Linux",
        ipAddress: "127.0.0.3",
        expiresAt: exp,
        lastActiveAt: now,
        createdAt: now,
      },
    ]);
  });

  it("lists only owning user sessions without exposing sessionToken", async () => {
    vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: userA, role: "customer" } as any,
      session: { id: sessA1 } as any,
    });

    const res = await getSessions();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.sessions.length).toBe(2);
    expect(data.sessions.find((s: any) => s.id === sessA1)?.isCurrent).toBe(true);
    expect(data.sessions.find((s: any) => s.id === sessA2)?.isCurrent).toBe(false);
    expect(data.sessions.every((s: any) => !("sessionToken" in s))).toBe(true);
  });

  it("blocks self-revoke (400) and cross-user revoke (404), and signs out other devices", async () => {
    vi.spyOn(authModule, "getAuthSession").mockResolvedValue({
      user: { id: userA, role: "customer" } as any,
      session: { id: sessA1 } as any,
    });

    const selfRes = await deleteSession(
      new NextRequest(`http://localhost:3000/api/account/sessions?sessionId=${sessA1}`, { method: "DELETE" })
    );
    expect(selfRes.status).toBe(400);

    const crossRes = await deleteSession(
      new NextRequest(`http://localhost:3000/api/account/sessions?sessionId=${sessB1}`, { method: "DELETE" })
    );
    expect(crossRes.status).toBe(404);

    const othersRes = await deleteSession(
      new NextRequest("http://localhost:3000/api/account/sessions?mode=others", { method: "DELETE" })
    );
    expect(othersRes.status).toBe(200);

    const afterList = await (await getSessions()).json();
    expect(afterList.sessions.map((s: any) => s.id)).toEqual([sessA1]);
  });
});
