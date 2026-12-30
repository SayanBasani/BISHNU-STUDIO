import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { products, productCategories, productImages } from "@/db/schema";
import { eq, ilike, and, or, asc, desc, sql, inArray, gt, gte, lte } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const categorySlug = searchParams.get("category")?.trim();
    const availableOnly = searchParams.get("availableOnly") !== "false";
    const inStockOnly = searchParams.get("inStock") === "true";
    const minPriceRaw = searchParams.get("minPrice");
    const maxPriceRaw = searchParams.get("maxPrice");
    const limitRaw = searchParams.get("limit");
    const sortParam = searchParams.get("sort")?.trim() || "featured";

    const parsedMinPrice = minPriceRaw !== null && minPriceRaw !== "" ? Number(minPriceRaw) : null;
    const parsedMaxPrice = maxPriceRaw !== null && maxPriceRaw !== "" ? Number(maxPriceRaw) : null;
    const parsedLimit = limitRaw !== null && limitRaw !== ""
      ? Math.min(Math.max(parseInt(limitRaw, 10) || 50, 1), 100)
      : null;

    const effectivePriceExpr = sql`coalesce(${products.discountedPrice}, ${products.price})`;
    const orderByClause =
      sortParam === "price_asc"
        ? asc(effectivePriceExpr)
        : sortParam === "price_desc"
        ? desc(effectivePriceExpr)
        : sortParam === "newest"
        ? desc(products.createdAt)
        : sortParam === "name_asc"
        ? asc(products.name)
        : desc(products.createdAt);

    let categoryId: string | undefined = undefined;
    if (categorySlug && categorySlug !== "all") {
      const cat = await db
        .select({ id: productCategories.id })
        .from(productCategories)
        .where(eq(productCategories.slug, categorySlug))
        .limit(1);
      if (cat.length > 0) {
        categoryId = cat[0].id;
      }
    }

    const conditions = [];
    if (availableOnly) {
      conditions.push(eq(products.isAvailable, true));
    }
    if (inStockOnly) {
      conditions.push(gt(products.stockQuantity, 0));
    }
    if (categoryId) {
      conditions.push(eq(products.categoryId, categoryId));
    }
    if (parsedMinPrice !== null && Number.isFinite(parsedMinPrice) && parsedMinPrice >= 0) {
      conditions.push(gte(effectivePriceExpr, parsedMinPrice));
    }
    if (parsedMaxPrice !== null && Number.isFinite(parsedMaxPrice) && parsedMaxPrice >= 0) {
      conditions.push(lte(effectivePriceExpr, parsedMaxPrice));
    }
    if (search) {
      conditions.push(
        or(
          ilike(products.name, `%${search}%`),
          ilike(products.description, `%${search}%`),
          ilike(products.sku, `%${search}%`)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const baseQuery = db
      .select({
        id: products.id,
        categoryId: products.categoryId,
        categoryName: productCategories.name,
        categorySlug: productCategories.slug,
        name: products.name,
        slug: products.slug,
        description: products.description,
        price: products.price,
        discountedPrice: products.discountedPrice,
        stockQuantity: products.stockQuantity,
        isAvailable: products.isAvailable,
        sku: products.sku,
        createdAt: products.createdAt,
      })
      .from(products)
      .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
      .where(whereClause)
      .orderBy(orderByClause);

    const prods = parsedLimit ? await baseQuery.limit(parsedLimit) : await baseQuery;

    // Fetch images only for matching products to prevent loading entire table
    const prodIds = prods.map((p) => p.id);
    let images: any[] = [];
    if (prodIds.length > 0) {
      images = await db
        .select()
        .from(productImages)
        .where(inArray(productImages.productId, prodIds));
    }

    const result = prods.map((prod) => {
      const prodImages = images
        .filter((img) => img.productId === prod.id)
        .sort((a, b) => {
          if (a.isPrimary !== b.isPrimary) {
            return b.isPrimary ? 1 : -1;
          }
          return (a.sortOrder || 0) - (b.sortOrder || 0);
        });
      return {
        ...prod,
        images: prodImages.map((i) => i.imageUrl),
        imageList: prodImages.map((i) => ({
          id: i.id,
          imageUrl: i.imageUrl,
          isPrimary: i.isPrimary,
          sortOrder: i.sortOrder,
        })),
        primaryImage: prodImages[0]?.imageUrl || "/placeholder-product.svg",
      };
    });

    const categories = await db
      .select()
      .from(productCategories)
      .orderBy(productCategories.sortOrder);

    const headers: Record<string, string> = {};
    if (!search && availableOnly && !inStockOnly && parsedMinPrice === null && parsedMaxPrice === null) {
      headers["Cache-Control"] = "public, s-maxage=60, stale-while-revalidate=300";
    } else {
      headers["Cache-Control"] = "no-store";
    }

    return NextResponse.json(
      {
        success: true,
        products: result,
        categories,
      },
      { headers }
    );
  } catch (error: any) {
    console.error("Fetch products failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}
