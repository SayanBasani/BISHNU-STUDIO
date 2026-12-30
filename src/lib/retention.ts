import { db } from "@/db";
import { orderFiles, orders } from "@/db/schema";
import { deleteFileFromStorage } from "@/lib/storage";
import { and, eq, inArray, isNotNull, lte } from "drizzle-orm";

/**
 * Only customer print source categories are eligible for scheduled auto-shredding.
 * Payment proofs, product images, and profile pictures are NEVER touched.
 */
export const PRINT_DOCUMENT_CATEGORIES = [
  "pvc_document",
  "general_document",
  "photo",
] as const;

const TERMINAL_ORDER_STATUSES = new Set(["completed", "cancelled"]);

export interface RetentionCleanupOptions {
  dryRun?: boolean;
  limit?: number;
  now?: number;
}

export interface RetentionCleanupResult {
  dryRun: boolean;
  checkedCount: number;
  eligibleCount: number;
  deletedCount: number;
  skippedActiveOrderCount: number;
  deletedFileIds: string[];
  failedFileIds: string[];
}

/**
 * Deletes expired customer print source documents (pvc_document, general_document, photo)
 * whose orders are completed/cancelled or unattached, while preserving all financial proofs.
 */
export async function cleanupExpiredPrintDocuments(
  options: RetentionCleanupOptions = {}
): Promise<RetentionCleanupResult> {
  const dryRun = Boolean(options.dryRun);
  const limit = Math.min(Math.max(Number(options.limit) || 100, 1), 200);
  const now = options.now ?? Date.now();

  const candidates = await db
    .select({
      fileId: orderFiles.id,
      orderId: orderFiles.orderId,
      storageKey: orderFiles.storageKey,
      fileCategory: orderFiles.fileCategory,
      orderStatus: orders.orderStatus,
    })
    .from(orderFiles)
    .leftJoin(orders, eq(orderFiles.orderId, orders.id))
    .where(
      and(
        inArray(orderFiles.fileCategory, [...PRINT_DOCUMENT_CATEGORIES]),
        eq(orderFiles.isDeleted, false),
        isNotNull(orderFiles.retentionExpiresAt),
        lte(orderFiles.retentionExpiresAt, now)
      )
    )
    .limit(limit);

  const deletedFileIds: string[] = [];
  const failedFileIds: string[] = [];
  let eligibleCount = 0;
  let skippedActiveOrderCount = 0;

  for (const row of candidates) {
    // Keep print files intact while an attached order is still active/in production
    if (row.orderId && row.orderStatus && !TERMINAL_ORDER_STATUSES.has(row.orderStatus)) {
      skippedActiveOrderCount += 1;
      continue;
    }

    eligibleCount += 1;
    if (dryRun) {
      deletedFileIds.push(row.fileId);
      continue;
    }

    try {
      await deleteFileFromStorage(row.storageKey);
      await db
        .update(orderFiles)
        .set({ isDeleted: true })
        .where(eq(orderFiles.id, row.fileId));
      deletedFileIds.push(row.fileId);
    } catch {
      failedFileIds.push(row.fileId);
    }
  }

  return {
    dryRun,
    checkedCount: candidates.length,
    eligibleCount,
    deletedCount: dryRun ? 0 : deletedFileIds.length,
    skippedActiveOrderCount,
    deletedFileIds,
    failedFileIds,
  };
}
