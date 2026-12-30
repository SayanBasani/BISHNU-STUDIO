import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";
import { middleware, validateCsrfOrigin } from "@/middleware";

describe("ROADMAP Index 32: Portable Security Headers & CSRF Origin Check", () => {
  it("allows same-origin state-changing API requests", () => {
    const req = new NextRequest("http://localhost:3000/api/orders", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
      },
    });
    expect(validateCsrfOrigin(req).allowed).toBe(true);
    expect(middleware(req).status).toBe(200);
  });

  it("rejects cross-origin POST/PUT/PATCH/DELETE requests with HTTP 403", async () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const req = new NextRequest("https://bishnustudio.com/api/orders", {
        method,
        headers: {
          host: "bishnustudio.com",
          origin: "https://evil.attacker.example",
        },
      });
      const res = middleware(req);
      expect(res.status).toBe(403);
      const body = await res.json();
      expect(body.error).toMatch(/Cross-origin/i);
    }
  });

  it("rejects cross-origin Referer when Origin is absent", () => {
    const req = new NextRequest("https://bishnustudio.com/api/orders/123/cancel", {
      method: "POST",
      headers: {
        host: "bishnustudio.com",
        referer: "https://phishing.example/page",
      },
    });
    expect(validateCsrfOrigin(req).allowed).toBe(false);
    expect(middleware(req).status).toBe(403);
  });

  it("allows safe GET requests, non-browser requests without Origin/Referer, and webhook exemptions", () => {
    expect(
      validateCsrfOrigin(
        new NextRequest("https://bishnustudio.com/api/products", {
          method: "GET",
          headers: {
            host: "bishnustudio.com",
            origin: "https://other.example",
          },
        })
      ).allowed
    ).toBe(true);

    expect(
      validateCsrfOrigin(
        new NextRequest("https://bishnustudio.com/api/orders", {
          method: "POST",
          headers: { host: "bishnustudio.com" },
        })
      ).allowed
    ).toBe(true);

    expect(
      validateCsrfOrigin(
        new NextRequest("https://bishnustudio.com/api/webhooks/razorpay", {
          method: "POST",
          headers: {
            host: "bishnustudio.com",
            origin: "https://api.razorpay.com",
          },
        })
      ).allowed
    ).toBe(true);
  });

  it("defines portable security headers in next.config.mjs (not vercel.json only)", () => {
    const nextConfigSrc = fs.readFileSync(
      path.resolve(process.cwd(), "next.config.mjs"),
      "utf8"
    );
    expect(nextConfigSrc).toContain("async headers()");
    expect(nextConfigSrc).toContain("X-Content-Type-Options");
    expect(nextConfigSrc).toContain("X-Frame-Options");
    expect(nextConfigSrc).toContain("Referrer-Policy");
    expect(nextConfigSrc).toContain("Permissions-Policy");
    expect(nextConfigSrc).toContain("Strict-Transport-Security");
    expect(nextConfigSrc).toContain("Content-Security-Policy");
  });
});
