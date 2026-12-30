"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useShopSettings } from "@/context/ShopSettingsContext";
import { formatINR } from "@/lib/utils";
import {
  ShoppingBag,
  Search,
  Check,
  AlertTriangle,
  ArrowRight,
  Filter,
  X,
} from "lucide-react";

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountedPrice: number | null;
  stockQuantity: number;
  isAvailable: boolean;
  sku: string;
  categoryName: string;
  categorySlug: string;
  primaryImage: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

const inFlightProductsRequests = new Map<string, Promise<any>>();

export default function ShopPage() {
  const { addItem, isInCart } = useCart();
  const { shop } = useShopSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [addedInfo, setAddedInfo] = useState<Record<string, { alreadyInCart: boolean; currentQuantity: number }>>({});
  const [addingId, setAddingId] = useState<string | null>(null);
  const latestRequestKeyRef = React.useRef<string>("");
  const searchBoxRef = React.useRef<HTMLDivElement>(null);
  const didMountSearchRef = React.useRef<boolean>(false);

  useEffect(() => {
    let active = true;
    fetchProducts(() => active);
    return () => {
      active = false;
    };
  }, [selectedCategory, sortBy, inStockOnly, maxPrice]);

  useEffect(() => {
    if (!didMountSearchRef.current) {
      didMountSearchRef.current = true;
      return;
    }
    const q = search.trim();
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchProducts(undefined, controller.signal);
      if (q.length >= 2) {
        const sugUrl = new URL("/api/products", window.location.origin);
        sugUrl.searchParams.set("search", q);
        sugUrl.searchParams.set("limit", "5");
        fetch(sugUrl.toString(), { signal: controller.signal })
          .then((r) => r.json())
          .then((d) => {
            if (!controller.signal.aborted && d?.success) {
              setSuggestions(d.products || []);
            }
          })
          .catch(() => {});
      } else {
        setSuggestions([]);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const fetchProducts = async (isActive?: () => boolean, signal?: AbortSignal) => {
    setLoading(true);
    try {
      const url = new URL("/api/products", window.location.origin);
      if (selectedCategory !== "all") {
        url.searchParams.set("category", selectedCategory);
      }
      if (search.trim()) {
        url.searchParams.set("search", search.trim());
      }
      if (inStockOnly) {
        url.searchParams.set("inStock", "true");
      }
      if (maxPrice) {
        url.searchParams.set("maxPrice", maxPrice);
      }
      if (sortBy && sortBy !== "featured") {
        url.searchParams.set("sort", sortBy);
      }
      const requestUrl = url.toString();
      latestRequestKeyRef.current = requestUrl;

      let pending = signal ? undefined : inFlightProductsRequests.get(requestUrl);
      if (!pending) {
        pending = fetch(requestUrl, { signal })
          .then((res) => res.json())
          .finally(() => {
            inFlightProductsRequests.delete(requestUrl);
          });
        if (!signal) {
          inFlightProductsRequests.set(requestUrl, pending);
        }
      }

      const data = await pending;
      if ((isActive && !isActive()) || signal?.aborted || latestRequestKeyRef.current !== requestUrl) {
        return;
      }
      if (data.success) {
        setProducts(data.products);
        if (categories.length === 0) {
          setCategories(data.categories);
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        console.error("Failed to load products:", err);
      }
    } finally {
      if ((!isActive || isActive()) && !signal?.aborted) {
        setLoading(false);
      }
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuggestionsOpen(false);
    fetchProducts();
  };

  const handleAddToCart = (product: Product) => {
    if (addingId === product.id || product.stockQuantity <= 0) return;
    setAddingId(product.id);

    const effectivePrice = product.discountedPrice || product.price;
    const result = addItem({
      id: `cart_prod_${product.id}`,
      itemType: "product",
      name: product.name,
      description: `SKU: ${product.sku} | Category: ${product.categoryName}`,
      quantity: 1,
      unitPrice: effectivePrice,
      totalPrice: effectivePrice,
      productId: product.id,
      configuration: {},
    }, { maxStock: product.stockQuantity });

    setAddedId(product.id);
    setAddedInfo((prev) => ({
      ...prev,
      [product.id]: {
        alreadyInCart: result.alreadyInCart,
        currentQuantity: result.currentQuantity,
      },
    }));

    setTimeout(() => {
      setAddingId(null);
    }, 300);

    setTimeout(() => {
      setAddedId((curr) => (curr === product.id ? null : curr));
      setAddedInfo((prev) => {
        const copy = { ...prev };
        delete copy[product.id];
        return copy;
      });
    }, 2200);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Bio */}
      <div className="space-y-3">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Stationery & Shop Supplies
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm max-w-2xl">
          Browse authentic office paper, student notebooks, computer accessories, desk binders, and daily printing supplies available directly at {shop.shopName}.
        </p>
      </div>

      {/* Filter, Search and Sort Bar */}
      <div className="flex flex-col gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Debounced Live Search & Instant Suggestions */}
          <div ref={searchBoxRef} className="relative w-full lg:max-w-sm">
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <input
                type="text"
                placeholder="Search products, pens, paper, SKU..."
                value={search}
                onFocus={() => setSuggestionsOpen(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSuggestionsOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSuggestionsOpen(false);
                }}
                aria-label="Search shop products"
                className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" aria-hidden="true" />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSuggestions([]);
                    setSuggestionsOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-2.5 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {suggestionsOpen && search.trim().length >= 2 && suggestions.length > 0 && (
              <div
                role="listbox"
                aria-label="Matching products"
                className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl py-1.5 z-40 animate-in fade-in"
              >
                {suggestions.map((sug) => (
                  <Link
                    key={sug.id}
                    href={`/shop/${sug.id}`}
                    onClick={() => setSuggestionsOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <img
                      src={sug.primaryImage || "/placeholder-product.svg"}
                      alt=""
                      className="w-9 h-9 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
                      onError={(e) => {
                        e.currentTarget.src = "/placeholder-product.svg";
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {sug.name}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 truncate">
                        {sug.sku}
                      </p>
                    </div>
                    <span className="text-xs font-bold price-tabular text-blue-600 dark:text-blue-400 shrink-0">
                      {formatINR(sug.discountedPrice || sug.price)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Availability, Price Ceiling & Sort Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setInStockOnly((v) => !v)}
              aria-pressed={inStockOnly}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                inStockOnly
                  ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300"
                  : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
              }`}
            >
              {inStockOnly ? "✓ In Stock Only" : "In Stock Only"}
            </button>

            <select
              aria-label="Filter by price ceiling"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            >
              <option value="">Any Price</option>
              <option value="200">Under ₹200</option>
              <option value="500">Under ₹500</option>
              <option value="1000">Under ₹1,000</option>
            </select>

            <div className="flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <label htmlFor="shop-sort-select" className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Sort:
              </label>
              <select
                id="shop-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
              >
                <option value="featured">Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Newest First</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Categories with Mobile Scroll Cue */}
        <div className="relative">
          <div className="flex items-center gap-2 overflow-x-auto snap-x snap-mandatory w-full pb-1 pr-8 scrollbar-none">
            <button
              onClick={() => setSelectedCategory("all")}
              className={`snap-start px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                selectedCategory === "all"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`snap-start px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                  selectedCategory === cat.slug
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white dark:from-slate-900 to-transparent md:hidden"
          />
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-busy="true" aria-label="Loading products">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className="surface-card overflow-hidden flex flex-col justify-between animate-pulse"
            >
              <div>
                <div className="w-full aspect-[4/3] bg-slate-200 dark:bg-slate-800" />
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-20" />
                    <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-24" />
                  </div>
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
                  <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-24 mt-1" />
                  <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-28" />
                </div>
              </div>
              <div className="p-4 pt-0">
                <div className="h-9 bg-slate-200 dark:bg-slate-800 rounded-xl w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-8 space-y-3">
          <ShoppingBag className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
            No products found
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Try adjusting your search query or selecting a different category.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setSelectedCategory("all");
              setInStockOnly(false);
              setMaxPrice("");
              setSortBy("featured");
            }}
            className="px-4 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => {
            const isOutOfStock = product.stockQuantity <= 0;
            const isLowStock = product.stockQuantity > 0 && product.stockQuantity < 10;
            const isJustAdded = addedId === product.id;

            return (
              <div
                key={product.id}
                className="surface-card-interactive overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <Link href={`/shop/${product.id}`} className="block relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <img
                      src={product.primaryImage || "/placeholder-product.svg"}
                      alt={product.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = "1";
                          img.src = "/placeholder-product.svg";
                        }
                      }}
                    />
                    {product.discountedPrice && (
                      <span className="absolute top-2.5 left-2.5 bg-red-600 text-white text-[10px] font-bold tabular-nums px-2 py-0.5 rounded shadow">
                        SAVE {Math.round(((product.price - product.discountedPrice) / product.price) * 100)}%
                      </span>
                    )}
                  </Link>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="font-mono text-[11px] truncate">{product.sku}</span>
                      <span className="font-medium text-blue-600 dark:text-blue-400 truncate max-w-[140px]">{product.categoryName}</span>
                    </div>

                    <Link href={`/shop/${product.id}`}>
                      <h3 className="font-semibold text-slate-900 dark:text-white text-sm hover:text-blue-600 dark:hover:text-blue-400 line-clamp-2 min-h-[2.5rem] transition-colors">
                        {product.name}
                      </h3>
                    </Link>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>

                    <div className="flex items-baseline gap-2 pt-2">
                      <span className="text-lg font-bold price-tabular text-slate-900 dark:text-white">
                        {formatINR(product.discountedPrice || product.price)}
                      </span>
                      {product.discountedPrice && (
                        <span className="text-xs price-tabular text-slate-400 line-through">
                          {formatINR(product.price)}
                        </span>
                      )}
                    </div>

                    {/* Stock Alert Badge */}
                    <div className="pt-1">
                      {isOutOfStock ? (
                        <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded">
                          Out of Stock
                        </span>
                      ) : isLowStock ? (
                        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded flex items-center gap-1 w-fit">
                          <AlertTriangle className="w-3 h-3" /> Only {product.stockQuantity} left
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                          In Stock ({product.stockQuantity} available)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  {isOutOfStock ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
                    >
                      Out of Stock
                    </button>
                  ) : isJustAdded ? (
                    <div className="w-full py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 bg-emerald-600 text-white shadow-sm transition">
                      <Check className="w-4 h-4" />
                      {addedInfo[product.id]?.alreadyInCart ? "Already in your cart" : "Added to Cart!"}
                    </div>
                  ) : isInCart({ itemType: "product", productId: product.id, configuration: {} }) ? (
                    <Link
                      href="/cart"
                      className="w-full py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition shadow-xs"
                    >
                      <Check className="w-4 h-4" /> In Cart · View Cart
                    </Link>
                  ) : (
                      <button
                      type="button"
                      disabled={addingId === product.id}
                      onClick={() => handleAddToCart(product)}
                      className="w-full py-2.5 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-sm btn-press"
                    >
                      <ShoppingBag className="w-4 h-4" /> Add to Cart
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
