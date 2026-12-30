import { describe, it, expect, vi } from "vitest";
import { AppValidationError, safeApiError } from "@/lib/errors";
import { TransactionDomainError } from "@/lib/tx";
import { MaintenanceModeError } from "@/lib/db-provider";

describe("ROADMAP Index 28: safeApiError Sanitization & Correlation IDs", () => {
  it("hides raw SQL / driver / filesystem details and returns correlation requestId on HTTP 500", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const secretDbError = new Error(
        'relation "orders" failed at postgresql://admin:supersecret@db.internal/prod on C:\\secrets\\key.pem'
      );
      (secretDbError as any).code = "42P01";

      const res = safeApiError(secretDbError, "Failed to process request.", {
        context: "Test Route",
      });

      expect(res.status).toBe(500);
      const body = await res.json();
      expect(body.error).toBe("Failed to process request.");
      expect(body.requestId).toMatch(/^err_[a-f0-9-]+$/);
      expect(JSON.stringify(body)).not.toContain("postgresql://");
      expect(JSON.stringify(body)).not.toContain("supersecret");
      expect(JSON.stringify(body)).not.toContain("orders");
      expect(JSON.stringify(body)).not.toContain("key.pem");
    } finally {
      errSpy.mockRestore();
    }
  });

  it("masks CRITICAL_STORAGE_ERROR SDK details and returns HTTP 503 with requestId", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const storageErr = new Error(
        "CRITICAL_STORAGE_ERROR: R2 PutObject failed for bucket private-prod at https://acct.r2.cloudflarestorage.com"
      );
      const res = safeApiError(storageErr, "Upload failed.", { context: "Upload" });

      expect(res.status).toBe(503);
      const body = await res.json();
      expect(body.error).toMatch(/Storage service is currently unavailable/i);
      expect(body.requestId).toMatch(/^err_/);
      expect(JSON.stringify(body)).not.toContain("r2.cloudflarestorage.com");
      expect(JSON.stringify(body)).not.toContain("private-prod");
    } finally {
      errSpy.mockRestore();
    }
  });

  it("preserves explicit AppValidationError, TransactionDomainError, and MaintenanceModeError messages", async () => {
    const valRes = safeApiError(
      new AppValidationError("Invalid coupon code.", 400, { code: "BAD_COUPON" }),
      "Fallback"
    );
    expect(valRes.status).toBe(400);
    expect(await valRes.json()).toEqual({
      error: "Invalid coupon code.",
      code: "BAD_COUPON",
    });

    const txRes = safeApiError(
      new TransactionDomainError(409, "Order already processed."),
      "Fallback"
    );
    expect(txRes.status).toBe(409);
    expect(await txRes.json()).toEqual({ error: "Order already processed." });

    const maintRes = safeApiError(
      new MaintenanceModeError("Read-only maintenance."),
      "Fallback"
    );
    expect(maintRes.status).toBe(503);
    expect(await maintRes.json()).toEqual({ error: "Read-only maintenance." });
  });

  it("supports explicit allowMessagePatterns while blocking non-matching errors", async () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const allowed = safeApiError(
        new Error("Insufficient stock for Notebook."),
        "Price calculation failed.",
        { allowMessagePatterns: [/^Insufficient stock/i] }
      );
      expect(allowed.status).toBe(400);
      expect(await allowed.json()).toEqual({
        error: "Insufficient stock for Notebook.",
      });

      const blocked = safeApiError(
        new Error("SELECT * FROM users WHERE password_hash = 'abc'"),
        "Price calculation failed.",
        { allowMessagePatterns: [/^Insufficient stock/i] }
      );
      expect(blocked.status).toBe(500);
      const body = await blocked.json();
      expect(body.error).toBe("Price calculation failed.");
      expect(body.requestId).toMatch(/^err_/);
      expect(JSON.stringify(body)).not.toContain("password_hash");
    } finally {
      errSpy.mockRestore();
    }
  });
});
