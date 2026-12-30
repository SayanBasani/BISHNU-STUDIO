import { describe, it, expect } from "vitest";
import { redactSensitiveText, redactErrorForLog } from "@/lib/log-sanitizer";

describe("ROADMAP Index 29: Log Sanitizer & Error Redaction", () => {
  it("redacts database URLs, R2 endpoints, auth headers, secrets, cookies, OTPs, keys, and emails", () => {
    const raw =
      "Failed connecting to postgresql://neondb_owner:SuperSecretPass@ep-abc.neon.tech/neondb " +
      "and libsql://token@db.turso.io with https://1234567890.r2.cloudflarestorage.com/bucket " +
      "Authorization=Bearer eyJhbGciOiJIUzI1NiJ9.secret " +
      "cookie: bishnu_session=abcdef1234567890 password=myPassword123 " +
      "otp: 482910 AKIAIOSFODNN7EXAMPLE user@example.com";

    const clean = redactSensitiveText(raw);

    expect(clean).not.toContain("SuperSecretPass");
    expect(clean).not.toContain("ep-abc.neon.tech");
    expect(clean).not.toContain("db.turso.io");
    expect(clean).not.toContain("r2.cloudflarestorage.com");
    expect(clean).not.toContain("eyJhbGciOiJIUzI1NiJ9");
    expect(clean).not.toContain("abcdef1234567890");
    expect(clean).not.toContain("myPassword123");
    expect(clean).not.toContain("482910");
    expect(clean).not.toContain("AKIAIOSFODNN7EXAMPLE");
    expect(clean).not.toContain("user@example.com");

    expect(clean).toContain("[REDACTED_DB_URL]");
    expect(clean).toContain("[REDACTED_R2_ENDPOINT]");
    expect(clean).toContain("[REDACTED_KEY]");
    expect(clean).toContain("[REDACTED_EMAIL]");
  });

  it("extracts only safe diagnostic fields from Error objects and strips stacks/headers", () => {
    const err = new Error("Connection failed to postgres://admin:pw@db/app");
    err.name = "DatabaseError";
    (err as any).code = "ECONNREFUSED";
    (err as any).$metadata = { httpStatusCode: 503 };
    (err as any).headers = { authorization: "Bearer secret_header" };

    const redacted = redactErrorForLog(err);

    expect(redacted.name).toBe("DatabaseError");
    expect(redacted.code).toBe("ECONNREFUSED");
    expect(redacted.statusCode).toBe(503);
    expect(redacted.message).toBe("Connection failed to [REDACTED_DB_URL]");
    expect((redacted as any).stack).toBeUndefined();
    expect((redacted as any).headers).toBeUndefined();
  });

  it("truncates excessively long log messages cleanly", () => {
    const huge = "x".repeat(1000);
    const clean = redactSensitiveText(huge);
    expect(clean.length).toBeLessThan(330);
    expect(clean).toContain("[truncated]");
  });
});
