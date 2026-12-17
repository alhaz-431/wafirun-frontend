"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Product } from "@/types";
import ProductCard from "./ProductCard";

export interface DefaultWafiranCategory {
  id: string;
  name: string;
  slug: string;
}

const RAW_WAFIRAN_CATEGORIES = [
  "Man Fashion",
  "Kids Collection",
  "Winter Collection",
  "T-shirt",
  "Ladies Fashion",
  "Combo Pack",
  "Trousers",
  "New Arrivals",
] as const;

export const DEFAULT_WAFIRAN_CATEGORIES: DefaultWafiranCategory[] =
  RAW_WAFIRAN_CATEGORIES.map((name) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    return { id: slug, name, slug };
  });

const DELETED_PRODUCTS_STORAGE_KEY = "wafiran_deleted_product_ids_v1";
const PRODUCT_CATEGORY_MAP_KEY = "wafiran_product_category_map_v1";
const MIN_MAIN_PAGE_PRODUCTS = 30;

function readLocalCategoryMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PRODUCT_CATEGORY_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function extractRawCategory(
  product: any,
  localMap: Record<string, string> = {}
): string {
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

  const pid = String(product?.id ?? product?._id ?? "").trim();
  const pname = String(product?.name ?? product?.title ?? "")
    .trim()
    .toLowerCase();

  if (pid && localMap[`id:${pid}`]) return localMap[`id:${pid}`];
  if (pname && localMap[`name:${pname}`]) return localMap[`name:${pname}`];

  return "";
}

function matchesSelectedCategory(
  product: any,
  selectedCategory: string,
  localMap: Record<string, string>
): boolean {
  const target = selectedCategory.trim().toLowerCase();
  if (!target || target === "all") return true;

  const rawCat = extractRawCategory(product, localMap).toLowerCase();
  const title = String(product?.name ?? product?.title ?? "").toLowerCase();
  const desc = String(product?.description ?? "").toLowerCase();

  if (rawCat === target || rawCat.includes(target)) return true;

  if (target.includes("man") || target.includes("men")) {
    return (
      rawCat.includes("man") ||
      rawCat.includes("men") ||
      title.includes("man") ||
      title.includes("men")
    );
  }
  if (target.includes("kid")) {
    return rawCat.includes("kid") || title.includes("kid");
  }
  if (target.includes("winter")) {
    return (
      rawCat.includes("winter") ||
      rawCat.includes("sleeve") ||
      title.includes("winter") ||
      title.includes("sleeve")
    );
  }
  if (target.includes("t-shirt") || target.includes("tshirt")) {
    return (
      rawCat.includes("t-shirt") ||
      rawCat.includes("tshirt") ||
      rawCat.includes("polo") ||
      title.includes("t-shirt") ||
      title.includes("tshirt") ||
      title.includes("polo")
    );
  }
  if (target.includes("ladies") || target.includes("women")) {
    return (
      rawCat.includes("ladies") ||
      rawCat.includes("women") ||
      title.includes("ladies") ||
      title.includes("women")
    );
  }

  return title.includes(target) || desc.includes(target);
}

function getProductId(product: any): string {
  return String(product?.id ?? product?._id ?? "");
}

function getProductKey(product: any, index: number): string {
  return String(
    product?.id ?? product?._id ?? product?.slug ?? `prod-${index}`
  );
}

function interleaveProductsEqually(
  products: Product[],
  localMap: Record<string, string>
): Product[] {
  if (products.length <= 1) return products;

  const buckets = new Map<string, Product[]>();
  const bucketOrder: string[] = [];

  for (const p of products) {
    const rawCat = extractRawCategory(p, localMap) || "__UNCATEGORIZED__";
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

function FiveFingerGuideBox() {
  return (
    <div className="mt-2 mb-0 flex justify-center">
      <div className="w-[210px] sm:w-[235px] overflow-hidden rounded-t-2xl border-x border-t border-emerald-950/15 bg-[#eef3ee] shadow-sm">
        <img
          src="/order-guide.png"
          alt="৫ আঙুলে নিয়ম — সহজে অর্ডার করুন"
          className="block h-auto w-full object-contain"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = "/logo.png";
          }}
        />
      </div>
    </div>
  );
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
  const [localCategoryMap, setLocalCategoryMap] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    setLocalCategoryMap(readLocalCategoryMap());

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
        // ignore
      }
    }

    syncDeletedIds();

    function handleStorageChange(e: StorageEvent) {
      if (e.key === DELETED_PRODUCTS_STORAGE_KEY) {
        syncDeletedIds();
      } else if (e.key === PRODUCT_CATEGORY_MAP_KEY) {
        setLocalCategoryMap(readLocalCategoryMap());
      }
    }

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  useEffect(() => {
    setShowAllProducts(false);
  }, [selectedCategory]);

  const activeProducts = useMemo(() => {
    if (hiddenProductIds.length === 0) return products;
    return products.filter((p) => {
      const pid = getProductId(p);
      return !pid || !hiddenProductIds.includes(pid);
    });
  }, [products, hiddenProductIds]);

  const balancedAllProducts = useMemo(
    () => interleaveProductsEqually(activeProducts, localCategoryMap),
    [activeProducts, localCategoryMap]
  );

  const normalizedCategory = selectedCategory.trim();
  const isFiltering =
    normalizedCategory !== "" && normalizedCategory.toLowerCase() !== "all";

  const categoryMatchedProducts = useMemo(() => {
    if (!isFiltering) {
      return balancedAllProducts;
    }
    return activeProducts.filter((p) =>
      matchesSelectedCategory(p, normalizedCategory, localCategoryMap)
    );
  }, [
    isFiltering,
    normalizedCategory,
    balancedAllProducts,
    activeProducts,
    localCategoryMap,
  ]);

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
    <section className="space-y-2">
      {visibleProducts.length === 0 ? (
        <>
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-6 text-center space-y-2.5 shadow-sm">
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
          <FiveFingerGuideBox />
        </>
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
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllProducts(true)}
                className="rounded-xl border border-amber-400/60 bg-emerald-950 px-5 py-2 text-xs sm:text-sm font-black text-amber-300 shadow-md hover:bg-emerald-900 transition cursor-pointer"
              >
                বাকি সব প্রোডাক্ট দেখুন ({categoryMatchedProducts.length} টি)
              </button>
            </div>
          )}

          <FiveFingerGuideBox />
        </>
      )}
    </section>
  );
}