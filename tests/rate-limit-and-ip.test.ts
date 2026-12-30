import { describe, it, expect, afterEach } from "vitest";
import {
  getClientIp,
  checkRateLimit,
  checkRateLimitAsync,
  setRateLimitStore,
} from "@/lib/rate-limit";

function reqWithHeaders(headers: Record<string, string>) {
  const h = new Headers(headers);
  return { headers: h };
}

describe("ROADMAP Index 31: Trusted Client IP & Distributed Rate Limiting", () => {
  afterEach(() => {
    setRateLimitStore(null);
  });

  it("prioritizes Cloudflare and Vercel platform headers over spoofed x-forwarded-for", () => {
    expect(
      getClientIp(
        reqWithHeaders({
          "cf-connecting-ip": "203.0.113.10",
          "x-vercel-forwarded-for": "198.51.100.5",
          "x-forwarded-for": "1.2.3.4, 5.6.7.8",
        })
      )
    ).toBe("203.0.113.10");

    expect(
      getClientIp(
        reqWithHeaders({
          "x-vercel-forwarded-for": "198.51.100.5",
          "x-forwarded-for": "1.2.3.4",
        })
      )
    ).toBe("198.51.100.5");
  });

  it("parses first valid IPv4/IPv6 token, strips ports/brackets, and rejects spoofed or oversized values", () => {
    expect(
      getClientIp(reqWithHeaders({ "x-forwarded-for": "192.0.2.42:8080, 10.0.0.1" }))
    ).toBe("192.0.2.42");

    expect(
      getClientIp(reqWithHeaders({ "x-real-ip": "[2001:db8::1]" }))
    ).toBe("2001:db8::1");

    expect(
      getClientIp(reqWithHeaders({ "x-forwarded-for": "not-an-ip-injection; DROP TABLE" }))
    ).toBe("127.0.0.1");

    expect(
      getClientIp(reqWithHeaders({ "x-forwarded-for": "9".repeat(200) }))
    ).toBe("127.0.0.1");

    expect(getClientIp(reqWithHeaders({}))).toBe("127.0.0.1");
  });

  it("enforces in-memory rate limits cleanly with retryAfterSec", () => {
    const id = `rl_test_${Date.now()}`;
    expect(checkRateLimit(id, "login", { limit: 2, windowMs: 10_000 }).allowed).toBe(true);
    expect(checkRateLimit(id, "login", { limit: 2, windowMs: 10_000 }).allowed).toBe(true);
    const blocked = checkRateLimit(id, "login", { limit: 2, windowMs: 10_000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it("delegates checkRateLimitAsync to a configured distributed RateLimitStore", async () => {
    let calls = 0;
    setRateLimitStore({
      async check(key, options) {
        calls += 1;
        expect(key).toBe("otp:203.0.113.55");
        expect(options.limit).toBe(3);
        return { allowed: false, remaining: 0, retryAfterSec: 42 };
      },
    });

    const result = await checkRateLimitAsync("203.0.113.55", "otp", {
      limit: 3,
      windowMs: 60_000,
    });
    expect(calls).toBe(1);
    expect(result).toEqual({ allowed: false, remaining: 0, retryAfterSec: 42 });
  });
});
