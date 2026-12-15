"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Product } from "@/types";
import ProductCard from "./ProductCard";

export const DEFAULT_WAFIRAN_CATEGORIES = [
  { name: "Combo Pack", count: 77 },
  { name: "T-Shirt Combo", count: 50 },
  { name: "Trouser & T shirt Combo", count: 9 },
  { name: "Trouser Combo", count: 8 },
  { name: "Full Sleeve Combo", count: 10 },
  { name: "Cotton T-Shirt", count: 20 },
  { name: "Sports T-shirt", count: 65 },
  { name: "T-shirt", count: 18 },
  { name: "Full Sleeve T-shirt-ALL", count: 38 },
  { name: "Kids", count: 23 },
  { name: "Men's Shorts", count: 13 },
  { name: "Mystery Box", count: 3 },
  { name: "Polo T-shirt", count: 22 },
  { name: "Trousers", count: 19 },
  { name: "Winter Exclusive", count: 38 },
  { name: "T-shirt Contrast", count: 0 },
] as const;

const ADMIN_CATEGORIES_STORAGE_KEY = "wafiran_admin_categories_v1";
const DELETED_PRODUCTS_STORAGE_KEY = "wafiran_deleted_product_ids_v1";
const MIN_MAIN_PAGE_PRODUCTS = 30;

function extractRawCategory(product: any): string {
  const candidates = [
    typeof product?.category === "string" ? product.category : "",
    product?.category?.name,
    product?.category?.title,
    product?.categoryName,
    product?.categoryTitle,
    typeof product?.subCategory === "string" ? product.subCategory : "",
    product?.subCategory?.name,
    Array.isArray(product?.categories)
      ? typeof product.categories[0] === "string"
        ? product.categories[0]
        : product.categories[0]?.name || product.categories[0]?.title
      : "",
  ];

  for (const c of candidates) {
    if (typeof c === "string" && c.trim() !== "") {
      return c.trim();
    }
  }
  return "";
}

function getProductId(product: any): string {
  return String(product?.id ?? product?._id ?? "");
}

function getProductKey(product: any, index: number): string {
  return String(
    product?.id ?? product?._id ?? product?.slug ?? `prod-${index}`
  );
}

/**
 * বিভিন্ন ক্যাটাগরি থেকে সমানভাবে (round-robin) প্রোডাক্ট সাজিয়ে আনে,
 * যাতে কোনো একটি ক্যাটাগরি পুরো লিস্ট দখল না করে এবং সব ক্যাটাগরির পণ্য সমানভাবে দেখা যায়।
 */
function interleaveProductsEqually(products: Product[]): Product[] {
  if (products.length <= 1) return products;

  const buckets = new Map<string, Product[]>();
  const bucketOrder: string[] = [];

  for (const p of products) {
    const rawCat = extractRawCategory(p) || "__UNCATEGORIZED__";
    const normKey = rawCat.toLowerCase();
    if (!buckets.has(normKey)) {
      buckets.set(normKey, []);
      bucketOrder.push(normKey);
    }
    buckets.get(normKey)!.push(p);
  }

  const result: Product[] = [];
  let addedInRound = true;

  while (addedInRound) {
    addedInRound = false;
    for (const key of bucketOrder) {
      const list = buckets.get(key);
      if (list && list.length > 0) {
        const nextItem = list.shift()!;
        result.push(nextItem);
        addedInRound = true;
      }
    }
  }

  return result;
}

export default function CategoryProductBrowser({
  products,
  minMainCount = MIN_MAIN_PAGE_PRODUCTS,
}: {
  products: Product[];
  minMainCount?: number;
}) {
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [showAllProducts, setShowAllProducts] = useState<boolean>(false);
  const [customAdminCategories, setCustomAdminCategories] = useState<string[]>(
    []
  );
  const [hiddenProductIds, setHiddenProductIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ADMIN_CATEGORIES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const names = parsed
            .map((item: any) =>
              typeof item === "string" ? item : item?.name || item?.title || ""
            )
            .map((s: string) => s.trim())
            .filter(Boolean);
          setCustomAdminCategories(names);
        }
      }
    } catch {
      // ignore storage error
    }

    function syncDeletedIds() {
      try {
        const raw = localStorage.getItem(DELETED_PRODUCTS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setHiddenProductIds(parsed.map((x) => String(x)).filter(Boolean));
          }
        }
      } catch {
        // ignore storage error
      }
    }

    syncDeletedIds();

    function handleStorageChange(e: StorageEvent) {
      if (e.key === DELETED_PRODUCTS_STORAGE_KEY) {
        syncDeletedIds();
      } else if (e.key === ADMIN_CATEGORIES_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setCustomAdminCategories(
              parsed.map((x: any) => String(x).trim()).filter(Boolean)
            );
          }
        } catch {
          // ignore
        }
      }
    }

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // অ্যাডমিন থেকে ডিলিট হওয়া প্রোডাক্ট বাদ দিয়ে সক্রিয় প্রোডাক্ট লিস্ট
  const activeProducts = useMemo(() => {
    if (hiddenProductIds.length === 0) return products;
    return products.filter((p) => {
      const pid = getProductId(p);
      return !pid || !hiddenProductIds.includes(pid);
    });
  }, [products, hiddenProductIds]);

  // প্রোডাক্ট থেকে লাইভ কাউন্ট হিসাব
  const liveCategoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of activeProducts) {
      const rawCat = extractRawCategory(p).toLowerCase();
      if (rawCat) {
        counts.set(rawCat, (counts.get(rawCat) || 0) + 1);
      }
    }
    return counts;
  }, [activeProducts]);

  // ডিফল্ট ক্যাটাগরি + অ্যাডমিন/প্রোডাক্ট থেকে আসা ক্যাটাগরি একত্রিত করা
  const mergedCategories = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();

    for (const item of DEFAULT_WAFIRAN_CATEGORIES) {
      const liveCount = liveCategoryCounts.get(item.name.toLowerCase());
      map.set(item.name.toLowerCase(), {
        name: item.name,
        count:
          typeof liveCount === "number" && liveCount > 0 ? liveCount : item.count,
      });
    }

    for (const rawCat of customAdminCategories) {
      const key = rawCat.toLowerCase();
      const liveCount = liveCategoryCounts.get(key) || 0;
      if (!map.has(key)) {
        map.set(key, { name: rawCat, count: liveCount });
      } else if (liveCount > 0) {
        map.set(key, { ...map.get(key)!, count: liveCount });
      }
    }

    for (const p of activeProducts) {
      const rawCat = extractRawCategory(p);
      if (!rawCat) continue;
      const key = rawCat.toLowerCase();
      const liveCount = liveCategoryCounts.get(key) || 1;
      if (!map.has(key)) {
        map.set(key, { name: rawCat, count: liveCount });
      } else {
        map.set(key, { ...map.get(key)!, count: liveCount });
      }
    }

    return Array.from(map.values());
  }, [customAdminCategories, liveCategoryCounts, activeProducts]);

  // সব ক্যাটাগরির পণ্য সমানভাবে সাজানো
  const balancedAllProducts = useMemo(
    () => interleaveProductsEqually(activeProducts),
    [activeProducts]
  );

  // নির্বাচিত ক্যাটাগরি অনুযায়ী ফিল্টার
  const categoryMatchedProducts = useMemo(() => {
    if (activeCategory === "ALL") {
      return balancedAllProducts;
    }

    const target = activeCategory.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const cat = extractRawCategory(p).toLowerCase();
      const title = String(
        (p as any)?.name || (p as any)?.title || ""
      ).toLowerCase();
      return cat === target || cat.includes(target) || title.includes(target);
    });
  }, [activeCategory, balancedAllProducts, activeProducts]);

  // মেইন পেজে "ALL" থাকলে অন্তত minMainCount (ডিফল্ট 30) বা তার বেশি প্রোডাক্ট দেখানো
  const visibleProducts = useMemo(() => {
    if (activeCategory !== "ALL" || showAllProducts) {
      return categoryMatchedProducts;
    }
    const targetCount = Math.max(minMainCount, 30);
    return categoryMatchedProducts.slice(0, targetCount);
  }, [activeCategory, showAllProducts, categoryMatchedProducts, minMainCount]);

  const hasMoreInMainView =
    activeCategory === "ALL" &&
    !showAllProducts &&
    categoryMatchedProducts.length > visibleProducts.length;

  return (
    <section className="space-y-5">
      {/* Category Selector Bar */}
      <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-xl bg-emerald-950 px-4 py-1.5 text-sm font-black text-amber-300 shadow-xs">
              ক্যাটাগরি ও সব পণ্য
            </span>
            <span className="text-xs font-extrabold text-emerald-900">
              দেখানো হচ্ছে: {visibleProducts.length} /{" "}
              {categoryMatchedProducts.length} টি
            </span>
          </div>

          <span className="text-xs font-semibold text-slate-500">
            যেকোনো ক্যাটাগরিতে ক্লিক করে প্রোডাক্ট বেছে নিন
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveCategory("ALL");
              setShowAllProducts(false);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              activeCategory === "ALL"
                ? "bg-emerald-950 text-amber-300 shadow-sm"
                : "bg-slate-100 text-emerald-950 hover:bg-amber-100"
            }`}
          >
            সব ক্যাটাগরি ({activeProducts.length})
          </button>

          {mergedCategories.map((cat) => {
            const isSelected = activeCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.name);
                  setShowAllProducts(false);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-emerald-950 text-amber-300 shadow-sm"
                    : "bg-emerald-950/[0.04] text-emerald-950 border border-emerald-950/10 hover:border-amber-400 hover:bg-amber-50"
                }`}
              >
                <span>{cat.name}</span>
                {cat.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                      isSelected
                        ? "bg-amber-400 text-emerald-950"
                        : "bg-white text-emerald-900 border border-emerald-950/10"
                    }`}
                  >
                    {cat.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Products Grid */}
      {visibleProducts.length === 0 ? (
        <div className="rounded-2xl border border-emerald-950/15 bg-white p-8 text-center space-y-3 shadow-sm">
          <p className="text-sm font-extrabold text-emerald-950">
            &ldquo;{activeCategory}&rdquo; ক্যাটাগরিতে এখন কোনো প্রোডাক্ট দেখানো
            যাচ্ছে না।
          </p>
          <p className="text-xs text-slate-500">
            অ্যাডমিন প্যানেল থেকে এই ক্যাটাগরিতে নতুন প্রোডাক্ট যোগ করলে এখানে
            স্বয়ংক্রিয়ভাবে দেখাবে।
          </p>
          <button
            type="button"
            onClick={() => setActiveCategory("ALL")}
            className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition cursor-pointer"
          >
            সব প্রোডাক্ট দেখুন
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {visibleProducts.map((product, index) => (
              <ProductCard
                key={getProductKey(product, index)}
                product={product}
              />
            ))}
          </div>

          {hasMoreInMainView && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowAllProducts(true)}
                className="rounded-xl border border-amber-400/60 bg-emerald-950 px-5 py-2.5 text-xs sm:text-sm font-black text-amber-300 shadow-md hover:bg-emerald-900 transition cursor-pointer"
              >
                বাকি সব প্রোডাক্ট দেখুন ({categoryMatchedProducts.length} টি)
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}