"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import HeroBanner from "@/components/HeroBanner";
import BannerOfferSection from "@/components/BannerOfferSection";
import CategoryFilter from "@/components/CategoryBar";
import CategoryProductBrowser from "@/components/CategoryProductBrowser";
import ProductGrid from "@/components/ProductGrid";
import OfferPopupModal from "@/components/OfferPopupModal";
import FeaturedBestSellingSection from "@/components/FeaturedBestSellingSection";
import SpecialDiscountBanner from "@/components/SpecialDiscountBanner";
import NewArrivalsSection from "@/components/NewArrivalsSection";
import WhyChooseWafiranBanner from "@/components/WhyChooseWafiranBanner";
import FaqSection from "@/components/FaqSection";
import GiftPage from "@/components/giftpage";
import MysteryBoxSection from "@/components/MysteryBoxSection";
import NoticeBanner from "@/components/NoticeBanner";
import { Category, Product } from "@/types";

const DELETED_PRODUCTS_STORAGE_KEY = "wafiran_deleted_product_ids_v1";
const DELETED_CATEGORIES_STORAGE_KEY = "wafiran_deleted_category_ids_v1";
const PRODUCT_CATEGORY_MAP_KEY = "wafiran_product_category_map_v1";
const PRODUCTS_CACHE_KEY = "wafiran_products_cache_v1";
const CATEGORIES_CACHE_KEY = "wafiran_categories_cache_v1";
const CATEGORIES_CHANNEL_NAME = "wafiran_categories_sync";
const HEADER_OFFSET = 88;

function readStringArray(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((x) => String(x)).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    "https://wafiranbackend-1.onrender.com/api/v1"
  ).replace(/\/+$/, "");
}

function extractProductsList(raw: any): Product[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data?.products)
    ? raw.data.products
    : Array.isArray(raw?.data?.data)
    ? raw.data.data
    : Array.isArray(raw?.products)
    ? raw.products
    : Array.isArray(raw?.data)
    ? raw.data
    : [];
  return Array.isArray(list) ? list : [];
}

function extractCategoriesList(raw: any): Category[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data?.categories)
    ? raw.data.categories
    : Array.isArray(raw?.data?.data)
    ? raw.data.data
    : Array.isArray(raw?.categories)
    ? raw.categories
    : Array.isArray(raw?.data)
    ? raw.data
    : [];
  return Array.isArray(list) ? list : [];
}

function HomeContent() {
  const searchParams = useSearchParams();
  const searchQuery = (searchParams?.get("search") || "").trim().toLowerCase();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [scrollRequestKey, setScrollRequestKey] = useState<number>(0);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [deletedCategoryIds, setDeletedCategoryIds] = useState<string[]>([]);
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const hasMountedScrollRef = useRef(false);
  const hasCachedProductsRef = useRef(false);

  const scrollToProductsNow = useCallback(() => {
    if (typeof window === "undefined") return;

    const performScroll = () => {
      const target =
        document.getElementById("products") ||
        document.getElementById("products-section") ||
        document.querySelector('[data-category-products="true"]');
      if (!target) return;

      const top =
        target.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
      window.scrollTo({
        top: Math.max(0, top),
        behavior: "smooth",
      });
    };

    requestAnimationFrame(() => {
      performScroll();
      window.setTimeout(performScroll, 140);
      window.setTimeout(performScroll, 320);
    });
  }, []);

  const handleSelectCategory = useCallback((slug: string) => {
    setSelectedSlug(slug);
    setScrollRequestKey((prev) => prev + 1);
  }, []);

  const loadStoreData = useCallback(async (forceSync = false) => {
    const localDeletedProds = readStringArray(DELETED_PRODUCTS_STORAGE_KEY);
    const localDeletedCats = readStringArray(DELETED_CATEGORIES_STORAGE_KEY);
    setDeletedIds(localDeletedProds);
    setDeletedCategoryIds(localDeletedCats);

    const baseUrl = getApiBaseUrl();

    try {
      const [prodRes, catRes] = await Promise.all([
        fetch(`${baseUrl}/products`, { cache: "no-store" }).then((r) =>
          r.ok ? r.json() : Promise.reject(new Error("Products fetch failed"))
        ),
        fetch(`${baseUrl}/categories`, { cache: "no-store" }).then((r) =>
          r.ok ? r.json() : Promise.reject(new Error("Categories fetch failed"))
        ),
      ]);

      const safeProds = extractProductsList(prodRes);
      const safeCats = extractCategoriesList(catRes).filter((cat: any) => {
        const cid = String(cat?.id ?? cat?._id ?? "").trim();
        return !cid || !localDeletedCats.includes(cid);
      });

      if (safeProds.length > 0 || !hasCachedProductsRef.current || forceSync) {
        setProducts(safeProds);
      }
      setCategories(safeCats);

      try {
        if (safeProds.length > 0) {
          localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(safeProds));
        }
        localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(safeCats));
      } catch {
        // ignore storage quota errors
      }
    } catch {
      // keep cached data if network/cold-start fails
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setDeletedIds(readStringArray(DELETED_PRODUCTS_STORAGE_KEY));
    setDeletedCategoryIds(readStringArray(DELETED_CATEGORIES_STORAGE_KEY));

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

    try {
      const rawProds = localStorage.getItem(PRODUCTS_CACHE_KEY);
      if (rawProds) {
        const parsed = JSON.parse(rawProds);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProducts(parsed);
          setLoading(false);
          hasCachedProductsRef.current = true;
        }
      }

      const rawCats = localStorage.getItem(CATEGORIES_CACHE_KEY);
      if (rawCats) {
        const parsed = JSON.parse(rawCats);
        if (Array.isArray(parsed)) {
          const delCats = readStringArray(DELETED_CATEGORIES_STORAGE_KEY);
          setCategories(
            parsed.filter((cat: any) => {
              const cid = String(cat?.id ?? cat?._id ?? "").trim();
              return !cid || !delCats.includes(cid);
            })
          );
        }
      }
    } catch {
      // ignore
    }

    loadStoreData(false);

    const handleCategorySync = () => {
      loadStoreData(true);
    };

    window.addEventListener("wafiran:categories-updated", handleCategorySync);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(CATEGORIES_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event?.data === "updated") {
          handleCategorySync();
        }
      };
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        handleCategorySync();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener(
        "wafiran:categories-updated",
        handleCategorySync
      );
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      bc?.close();
    };
  }, [loadStoreData]);

  useEffect(() => {
    if (!hasMountedScrollRef.current) {
      hasMountedScrollRef.current = true;
      return;
    }
    scrollToProductsNow();
  }, [selectedSlug, scrollRequestKey, scrollToProductsNow]);

  const visibleCategories = useMemo(() => {
    if (deletedCategoryIds.length === 0) return categories;
    return categories.filter((cat: any) => {
      const cid = String(cat?.id ?? cat?._id ?? "").trim();
      return !cid || !deletedCategoryIds.includes(cid);
    });
  }, [categories, deletedCategoryIds]);

  const enrichedProducts = useMemo(() => {
    const seenIds = new Set<string>();

    return products
      .filter((p: any) => {
        const pid = String(p?.id ?? p?._id ?? "").trim();
        if (pid && deletedIds.includes(pid)) return false;
        if (pid) {
          if (seenIds.has(pid)) return false;
          seenIds.add(pid);
        }
        return true;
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

  const resultCount = selectedSlug
    ? filteredBySlug.length
    : searchedProducts.length;

  return (
    <div className="overflow-x-clip mb-0 pb-0">
      <OfferPopupModal onSelectCategory={handleSelectCategory} />

      <main className="mx-auto w-full max-w-[1920px] px-1.5 sm:px-3 pt-0.5 pb-0 mb-0 space-y-1.5">
        <BannerOfferSection onSelectCategory={handleSelectCategory}>
          <HeroBanner />
        </BannerOfferSection>

        <NoticeBanner />

        <div id="categories" className="scroll-mt-24">
          <CategoryFilter
            categories={visibleCategories}
            selectedSlug={selectedSlug}
            onSelect={handleSelectCategory}
            scrollTargetId="products"
            scrollOffset={HEADER_OFFSET}
          />
        </div>

        {/* Gift Section right below Categories */}
        <div id="gift" className="scroll-mt-24">
          <GiftPage />
        </div>

        {/* Mystery Box Section (Admin-managed with offers & animations) */}
        {!loading && !searchQuery && !selectedSlug && (
          <div id="mystery-box" className="scroll-mt-24">
            <MysteryBoxSection />
          </div>
        )}

        {!loading &&
          !searchQuery &&
          !selectedSlug &&
          enrichedProducts.length > 0 && (
            <FeaturedBestSellingSection
              products={enrichedProducts}
              onSelectCategory={handleSelectCategory}
            />
          )}

        {searchQuery && (
          <div className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-emerald-950/5 px-4 py-2 text-xs">
            <span className="font-semibold text-emerald-950">
              “<span className="font-extrabold">{searchQuery}</span>” এর জন্য{" "}
              <span className="font-extrabold text-emerald-800">
                {resultCount}
              </span>{" "}
              টি পণ্য পাওয়া গেছে
            </span>
          </div>
        )}

        <div
          id="products"
          data-category-products="true"
          className="scroll-mt-24 mb-0 pb-0"
        >
          <div className="min-w-0 w-full mb-0 pb-0">
            {loading ? (
              <ProductGrid products={[]} loading={true} />
            ) : selectedSlug || searchQuery ? (
              <ProductGrid products={filteredBySlug} loading={false} />
            ) : enrichedProducts.length > 0 ? (
              <ProductGrid products={enrichedProducts} loading={false} />
            ) : (
              <CategoryProductBrowser
                products={enrichedProducts}
                selectedCategory={selectedSlug}
                onResetCategory={() => handleSelectCategory("")}
              />
            )}
          </div>
        </div>

        {!loading &&
          !searchQuery &&
          !selectedSlug &&
          enrichedProducts.length > 0 && (
            <div className="space-y-2 sm:space-y-2.5">
              <SpecialDiscountBanner onSelectCategory={handleSelectCategory} />
              <NewArrivalsSection
                products={enrichedProducts}
                onSelectCategory={handleSelectCategory}
              />
              <WhyChooseWafiranBanner />
              <FaqSection />
            </div>
          )}
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-[40vh]" />}>
      <HomeContent />
    </Suspense>
  );
}