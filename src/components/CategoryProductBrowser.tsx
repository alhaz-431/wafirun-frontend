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
  selectedCategory = "",
  onResetCategory,
  minMainCount = MIN_MAIN_PAGE_PRODUCTS,
}: {
  products: Product[];
  selectedCategory?: string;
  onResetCategory?: () => void;
  minMainCount?: number;
}) {
  const [showAllProducts, setShowAllProducts] = useState<boolean>(false);
  const [hiddenProductIds, setHiddenProductIds] = useState<string[]>([]);

  useEffect(() => {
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
      }
    }

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  useEffect(() => {
    setShowAllProducts(false);
  }, [selectedCategory]);

  // অ্যাডমিন থেকে ডিলিট হওয়া প্রোডাক্ট বাদ দিয়ে সক্রিয় প্রোডাক্ট লিস্ট
  const activeProducts = useMemo(() => {
    if (hiddenProductIds.length === 0) return products;
    return products.filter((p) => {
      const pid = getProductId(p);
      return !pid || !hiddenProductIds.includes(pid);
    });
  }, [products, hiddenProductIds]);

  // সব ক্যাটাগরির পণ্য সমানভাবে সাজানো
  const balancedAllProducts = useMemo(
    () => interleaveProductsEqually(activeProducts),
    [activeProducts]
  );

  const normalizedCategory = selectedCategory.trim();
  const isFiltering = normalizedCategory !== "" && normalizedCategory !== "ALL";

  // নির্বাচিত ক্যাটাগরি অনুযায়ী ফিল্টার
  const categoryMatchedProducts = useMemo(() => {
    if (!isFiltering) {
      return balancedAllProducts;
    }

    const target = normalizedCategory.toLowerCase();
    return activeProducts.filter((p) => {
      const cat = extractRawCategory(p).toLowerCase();
      const title = String(
        (p as any)?.name || (p as any)?.title || ""
      ).toLowerCase();
      return cat === target || cat.includes(target) || title.includes(target);
    });
  }, [isFiltering, normalizedCategory, balancedAllProducts, activeProducts]);

  // মেইন পেজে অল থাকলে অন্তত minMainCount (ডিফল্ট 30) বা তার বেশি প্রোডাক্ট দেখানো
  const visibleProducts = useMemo(() => {
    if (isFiltering || showAllProducts) {
      return categoryMatchedProducts;
    }
    const targetCount = Math.max(minMainCount, 30);
    return categoryMatchedProducts.slice(0, targetCount);
  }, [isFiltering, showAllProducts, categoryMatchedProducts, minMainCount]);

  const hasMoreInMainView =
    !isFiltering &&
    !showAllProducts &&
    categoryMatchedProducts.length > visibleProducts.length;

  return (
    <section className="space-y-5">
      {visibleProducts.length === 0 ? (
        <div className="rounded-2xl border border-emerald-950/15 bg-white p-8 text-center space-y-3 shadow-sm">
          <p className="text-sm font-extrabold text-emerald-950">
            &ldquo;{normalizedCategory}&rdquo; ক্যাটাগরিতে এখন কোনো প্রোডাক্ট
            দেখানো যাচ্ছে না।
          </p>
          <p className="text-xs text-slate-500">
            অ্যাডমিন প্যানেল থেকে এই ক্যাটাগরিতে নতুন প্রোডাক্ট যোগ করলে এখানে
            স্বয়ংক্রিয়ভাবে দেখাবে।
          </p>
          {onResetCategory && (
            <button
              type="button"
              onClick={onResetCategory}
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition cursor-pointer"
            >
              সব প্রোডাক্ট দেখুন
            </button>
          )}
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