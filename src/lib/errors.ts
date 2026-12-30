import crypto from "crypto";
import { NextResponse } from "next/server";
import { MaintenanceModeError } from "./db-provider";
import { TransactionDomainError } from "./tx";
import { redactErrorForLog } from "./log-sanitizer";

/**
 * Explicit domain error whose message is intentionally safe to return
 * to API callers with an HTTP 4xx/5xx status code.
 */
export class AppValidationError extends Error {
  public readonly statusCode: number;
  public readonly payload?: Record<string, any>;

  constructor(
    message: string,
    statusCode: number = 400,
    payload?: Record<string, any>
  ) {
    super(message);
    this.name = "AppValidationError";
    this.statusCode = statusCode;
    this.payload = payload;
  }
}

export interface SafeApiErrorOptions {
  /** HTTP status for unexpected errors (defaults to 500). */
  status?: number;
  /** Optional label for server-side logging context. */
  context?: string;
  /** Optional existing correlation request ID. */
  requestId?: string;
  /**
   * Optional allowlist of safe domain message prefixes/patterns for legacy
   * thrown Errors that have not yet been migrated to AppValidationError.
   * Never include SQL, filesystem paths, URLs, or SDK error text.
   */
  allowMessagePatterns?: RegExp[];
}

function generateErrorRequestId(): string {
  return `err_${crypto.randomUUID().slice(0, 12)}`;
}

/**
 * Convert an unknown thrown error into a safe NextResponse that never leaks
 * raw internal SQL, stack traces, filesystem paths, URLs, or driver/SDK text.
 */
export function safeApiError(
  error: unknown,
  fallbackMessage: string,
  options?: SafeApiErrorOptions
): NextResponse {
  if (error instanceof TransactionDomainError) {
    return NextResponse.json(
      { error: error.message, ...(error.payload || {}) },
      { status: error.statusCode }
    );
  }

  if (error instanceof AppValidationError) {
    return NextResponse.json(
      { error: error.message, ...(error.payload || {}) },
      { status: error.statusCode }
    );
  }

  if (error instanceof MaintenanceModeError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode || 503 }
    );
  }

  const rawMessage =
    error instanceof Error && typeof error.message === "string"
      ? error.message
      : "";

  // Allow explicitly allowlisted safe domain messages (e.g. "SWITCH REJECTED: ...")
  if (
    rawMessage &&
    options?.allowMessagePatterns &&
    options.allowMessagePatterns.some((pattern) => pattern.test(rawMessage))
  ) {
    return NextResponse.json(
      { error: rawMessage },
      { status: options?.status ?? 400 }
    );
  }

  const requestId = options?.requestId || generateErrorRequestId();
  const status = options?.status ?? 500;
  const label = options?.context || "API";
  const redacted = redactErrorForLog(error);

  console.error(
    `[${label}] requestId=${requestId}`,
    redacted
  );

  // Storage configuration errors must still inform operators without leaking raw SDK details
  if (rawMessage.startsWith("CRITICAL_STORAGE_ERROR")) {
    return NextResponse.json(
      {
        error: "Storage service is currently unavailable. Please contact support.",
        requestId,
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    {
      error: fallbackMessage,
      requestId,
    },
    { status }
  );
}
