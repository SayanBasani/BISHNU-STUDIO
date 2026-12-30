import { NextRequest, NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { validateFileBuffer, saveFileToStorage, deleteFileFromStorage, FileCategory } from "@/lib/storage";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { db } from "@/db";
import { orderFiles } from "@/db/schema";
import { z } from "zod";
import { safeApiError } from "@/lib/errors";

const fileCategorySchema = z.enum([
  "pvc_document",
  "general_document",
  "photo",
  "product_image",
  "payment_proof",
  "profile_picture",
]);

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthSession();
    if (!auth?.user) {
      return NextResponse.json(
        { error: "Please log in to upload documents." },
        { status: 401 }
      );
    }

    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(ip, "upload", { limit: 20, windowMs: 60 * 1000 });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Upload rate limit reached. Please wait ${rateCheck.retryAfterSec}s.` },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawCategory = formData.get("category");
    const parsedCategory = fileCategorySchema.safeParse(
      typeof rawCategory === "string" && rawCategory.trim().length > 0
        ? rawCategory.trim()
        : "general_document"
    );

    if (!parsedCategory.success) {
      return NextResponse.json(
        { error: "Invalid file category specified." },
        { status: 400 }
      );
    }

    const category: FileCategory = parsedCategory.data;

    // Prevent customers from abusing public unauthenticated download categories
    if (
      category === "product_image" &&
      auth.user.role !== "admin" &&
      auth.user.role !== "staff"
    ) {
      return NextResponse.json(
        { error: "Forbidden. Only administrators can upload public catalog images." },
        { status: 403 }
      );
    }

    if (category === "profile_picture") {
      return NextResponse.json(
        { error: "Forbidden. Upload profile pictures through /api/account/avatar." },
        { status: 403 }
      );
    }

    if (!file) {
      return NextResponse.json(
        { error: "No file was selected for upload." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Validate magic bytes, format, and size
    const validation = await validateFileBuffer(buffer, file.type, category);
    if (!validation.isValid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // Save to private storage with cryptographic safe name
    const stored = await saveFileToStorage(
      buffer,
      file.name,
      category,
      validation.mimeType!,
      validation.pageCount
    );

    // Retention: 30 days default
    const retentionMs = 30 * 24 * 60 * 60 * 1000;
    const retentionExpiresAt = Date.now() + retentionMs;

    try {
      // Record in database
      await db.insert(orderFiles).values({
        id: stored.fileId,
        uploadedByUserId: auth.user.id,
        originalFilename: stored.originalFilename,
        storedFilename: stored.storedFilename,
        storageKey: stored.storageKey,
        fileSize: stored.fileSize,
        mimeType: stored.mimeType,
        fileCategory: stored.fileCategory,
        pageCount: stored.pageCount || 1,
        retentionExpiresAt,
        isDeleted: false,
      });
    } catch (dbError) {
      // Orphan cleanup: delete uploaded object immediately if database metadata persistence fails
      await deleteFileFromStorage(stored.storageKey).catch((cleanupErr) => {
        console.error("Failed to clean up orphan uploaded file after DB error:", cleanupErr);
      });
      throw dbError;
    }

    return NextResponse.json({
      success: true,
      file: {
        fileId: stored.fileId,
        originalFilename: stored.originalFilename,
        fileSize: stored.fileSize,
        mimeType: stored.mimeType,
        pageCount: stored.pageCount || 1,
        downloadUrl: `/api/files/download/${stored.fileId}`,
      },
    });
  } catch (error: any) {
    return safeApiError(
      error,
      "File upload failed. Please verify the document and try again.",
      { context: "File Upload" }
    );
  }
}
