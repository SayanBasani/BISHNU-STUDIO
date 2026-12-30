import { NextResponse } from "next/server";
import { MaintenanceModeError } from "./db-provider";

/**
 * Thrown inside `db.transaction(...)` when a domain invariant or concurrency
 * guard rejects the operation and needs PostgreSQL rollback + clean HTTP status.
 */
export class TransactionDomainError extends Error {
  public readonly statusCode: number;
  public readonly payload?: Record<string, any>;

  constructor(
    statusCode: number,
    message: string,
    payload?: Record<string, any>
  ) {
    super(message);
    this.name = "TransactionDomainError";
    this.statusCode = statusCode;
    this.payload = payload;
  }
}

export function mapTransactionErrorToResponse(
  error: unknown,
  fallbackMessage: string
): NextResponse | null {
  if (error instanceof TransactionDomainError) {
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
  return null;
}
