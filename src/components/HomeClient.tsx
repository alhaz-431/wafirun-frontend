"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import HeroBanner from "@/components/HeroBanner";
import CategoryFilter from "@/components/CategoryBar";
import CategoryProductBrowser from "@/components/CategoryProductBrowser";
import ProductGrid from "@/components/ProductGrid";
import {
  LeftOrderGuideSidebar,
  RightOffersSidebar,
} from "@/components/StorefrontSidebars";
import { api } from "@/lib/api";
import type { Category, Product } from "@/types";

const DELETED_PRODUCTS_STORAGE_KEY = "wafiran_deleted_product_ids_v1";
const PRODUCT_CATEGORY_MAP_KEY = "wafiran_product_category_map_v1";
const PRODUCTS_CACHE_KEY = "wafiran_products_cache_v1";
const CATEGORIES_CACHE_KEY = "wafiran_categories_cache_v1";

export interface HomeClientProps {
  initialProducts?: Product[];
  initialCategories?: Category[];
}

function readCachedArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function HomeClient({
  initialProducts = [],
  initialCategories = [],
}: HomeClientProps) {
  const searchParams = useSearchParams();
  const searchQuery = (searchParams?.get("search") || "").trim().toLowerCase();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(initialProducts.length === 0);

  useEffect(() => {
    if (initialProducts.length === 0) {
      const cachedProducts = readCachedArray<Product>(PRODUCTS_CACHE_KEY);
      if (cachedProducts.length > 0) {
        setProducts(cachedProducts);
        setLoading(false);
      }
    }

    if (initialCategories.length === 0) {
      const cachedCategories = readCachedArray<Category>(CATEGORIES_CACHE_KEY);
      if (cachedCategories.length > 0) {
        setCategories(cachedCategories);
      }
    }

    try {
      const rawDel = localStorage.getItem(DELETED_PRODUCTS_STORAGE_KEY);
      if (rawDel) {
        const parsed = JSON.parse(rawDel);
        if (Array.isArray(parsed)) {
          setDeletedIds(parsed.map((x) => String(x)).filter(Boolean));
        }
      }
    } catch {
      // ignore
    }

    try {
      const rawMap = localStorage.getItem(PRODUCT_CATEGORY_MAP_KEY);
      if (rawMap) {
        const parsed = JSON.parse(rawMap);
        if (parsed && typeof parsed === "object") {
          setCategoryMap(parsed);
        }
      }
    } catch {
      // ignore
    }

    let active = true;

    async function refreshStoreData() {
      try {
        const [prodRes, catRes] = await Promise.all([
          api.getProducts(),
          api.getCategories(),
        ]);
        if (!active) return;

        const prodList = Array.isArray((prodRes as any)?.data)
          ? (prodRes as any).data
          : (prodRes as any)?.data?.products || [];
        const catList = Array.isArray((catRes as any)?.data)
          ? (catRes as any).data
          : (catRes as any)?.data?.categories || [];

        if (Array.isArray(prodList) && prodList.length > 0) {
          setProducts(prodList);
          try {
            localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(prodList));
          } catch {
            // ignore
          }
        }

        if (Array.isArray(catList) && catList.length > 0) {
          setCategories(catList);
          try {
            localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(catList));
          } catch {
            // ignore
          }
        }
      } catch {
        // ignore background refresh failures
      } finally {
        if (active) setLoading(false);
      }
    }

    refreshStoreData();

    return () => {
      active = false;
    };
  }, [initialProducts.length, initialCategories.length]);

  const enrichedProducts = useMemo(() => {
    return products
      .filter((p: any) => {
        const pid = String(p?.id ?? p?._id ?? "");
        return !pid || !deletedIds.includes(pid);
      })
      .map((p: any) => {
        const pid = String(p?.id ?? p?._id ?? "").trim();
        const pname = String(p?.name ?? p?.title ?? "")
          .trim()
          .toLowerCase();
        const existingCat =
          typeof p?.category === "string"
            ? p.category
            : p?.category?.name || p?.categoryName || "";

        const mappedCat =
          existingCat ||
          (pid && categoryMap[`id:${pid}`]) ||
          (pname && categoryMap[`name:${pname}`]) ||
          "";

        return {
          ...p,
          category: mappedCat || p?.category || "",
        };
      });
  }, [products, deletedIds, categoryMap]);

  const searchedProducts = useMemo(() => {
    if (!searchQuery) return enrichedProducts;
    return enrichedProducts.filter((p: any) => {
      const catName =
        typeof p?.category === "string" ? p.category : p?.category?.name || "";
      return (
        String(p?.name || p?.title || "")
          .toLowerCase()
          .includes(searchQuery) ||
        String(p?.description || "")
          .toLowerCase()
          .includes(searchQuery) ||
        String(catName).toLowerCase().includes(searchQuery)
      );
    });
  }, [enrichedProducts, searchQuery]);

  const filteredBySlug = useMemo(() => {
    if (!selectedSlug) return searchedProducts;
    const target = selectedSlug.trim().toLowerCase();
    return searchedProducts.filter((p: any) => {
      const catName = String(
        typeof p?.category === "string" ? p.category : p?.category?.name || ""
      ).toLowerCase();
      const catSlug = String(p?.category?.slug || "").toLowerCase();
      const cid = String(p?.categoryId || "").toLowerCase();
      return (
        catName === target ||
        catSlug === target ||
        cid === target ||
        catName.includes(target)
      );
    });
  }, [searchedProducts, selectedSlug]);

  return (
    <div className="overflow-x-clip mb-0 pb-0">
      <main className="mx-auto max-w-[1600px] px-3 sm:px-6 pt-2 pb-0 mb-0 space-y-2 sm:space-y-3">
        <HeroBanner />

        <div id="categories" className="scroll-mt-24">
          <CategoryFilter
            categories={categories}
            selectedSlug={selectedSlug}
            onSelect={setSelectedSlug}
          />
        </div>

        {searchQuery && (
          <div className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-emerald-950/5 px-4 py-2 text-xs">
            <span className="font-semibold text-emerald-950">
              “<span className="font-extrabold">{searchQuery}</span>” এর জন্য{" "}
              <span className="font-extrabold text-emerald-800">
                {filteredBySlug.length}
              </span>{" "}
              টি পণ্য পাওয়া গেছে
            </span>
          </div>
        )}

        <div id="products" className="scroll-mt-24 flex items-start gap-3 mb-0 pb-0">
          <LeftOrderGuideSidebar />

          <div className="min-w-0 flex-1 mb-0 pb-0">
            {loading && products.length === 0 ? (
              <ProductGrid products={[]} loading={true} />
            ) : selectedSlug || searchQuery ? (
              <ProductGrid products={filteredBySlug} loading={false} />
            ) : (
              <CategoryProductBrowser
                products={filteredBySlug}
                selectedCategory={selectedSlug}
                onResetCategory={() => setSelectedSlug("")}
              />
            )}
          </div>

          <RightOffersSidebar onSelectCategory={setSelectedSlug} />
        </div>
      </main>
    </div>
  );
}