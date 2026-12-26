"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Product } from "@/types";
import { useStore } from "@/context/StoreContext";
import CategoryOfferBadge from "@/components/CategoryOfferBadge";
import {
  calculateDiscountedPrice,
  getOfferCountdown,
  OfferCardItem,
  readOffersFromStorage,
} from "@/lib/offers";

interface ProductCardProps {
  product: Product;
}

const PRODUCT_CATEGORY_MAP_KEY = "wafiran_product_category_map_v1";
const OFFERS_CHANNEL_NAME = "wafiran_offers_sync";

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

function toSlug(value: string): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/_/g, "-");
}

function resolveCategoryLabel(
  productAny: any,
  localMap: Record<string, string>
): string {
  const candidates = [
    typeof productAny?.category === "string" ? productAny.category : "",
    productAny?.category?.name,
    productAny?.category?.title,
    productAny?.categoryName,
    productAny?.categoryTitle,
    typeof productAny?.subCategory === "string" ? productAny.subCategory : "",
    productAny?.subCategory?.name,
    Array.isArray(productAny?.categories)
      ? typeof productAny.categories[0] === "string"
        ? productAny.categories[0]
        : productAny.categories[0]?.name || productAny.categories[0]?.title
      : "",
  ];

  for (const val of candidates) {
    if (typeof val === "string" && val.trim() !== "") {
      return val.trim();
    }
  }

  const pid = String(productAny?.id ?? productAny?._id ?? "").trim();
  const pname = String(productAny?.name ?? productAny?.title ?? "")
    .trim()
    .toLowerCase();

  if (pid && localMap[`id:${pid}`]) {
    return localMap[`id:${pid}`];
  }
  if (pname && localMap[`name:${pname}`]) {
    return localMap[`name:${pname}`];
  }

  return "ক্যাটাগরি নেই";
}

function extractOfferPercent(offer?: OfferCardItem | null): number {
  if (!offer) return 0;
  const num = Number(offer.discountPercent);
  if (!Number.isNaN(num) && num > 0 && num <= 95) return num;

  const banglaMap: Record<string, string> = {
    "০": "0",
    "১": "1",
    "২": "2",
    "৩": "3",
    "৪": "4",
    "৫": "5",
    "৬": "6",
    "৭": "7",
    "৮": "8",
    "৯": "9",
  };
  const normalized = String(offer.badge || "").replace(
    /[০-৯]/g,
    (ch) => banglaMap[ch] ?? ch
  );
  const match = normalized.match(/(\d{1,2})\s*%/);
  if (match) {
    const parsed = Number(match[1]);
    if (parsed > 0 && parsed <= 95) return parsed;
  }
  return 0;
}

function pickBestMatchingOffer(
  offers: OfferCardItem[],
  categoryLabel: string,
  categorySlug?: string,
  now = new Date()
): OfferCardItem | null {
  const candidateSlugs = new Set(
    [
      categorySlug ? toSlug(categorySlug) : "",
      categoryLabel && categoryLabel !== "ক্যাটাগরি নেই"
        ? toSlug(categoryLabel)
        : "",
    ].filter(Boolean)
  );

  const activeOffers = offers.filter((o) => {
    if (o.isActive === false) return false;
    const cd = getOfferCountdown(o, now);
    if (cd?.expired) return false;

    const offerSlug = o.categorySlug ? toSlug(o.categorySlug) : "";
    if (!offerSlug) return true;
    return candidateSlugs.has(offerSlug);
  });

  if (activeOffers.length === 0) return null;

  return [...activeOffers].sort((a, b) => {
    const aSpecific = a.categorySlug ? 1 : 0;
    const bSpecific = b.categorySlug ? 1 : 0;
    if (bSpecific !== aSpecific) return bSpecific - aSpecific;
    return extractOfferPercent(b) - extractOfferPercent(a);
  })[0];
}

export default function ProductCard({ product }: ProductCardProps) {
  const store = useStore() as any;
  const addToCart = store?.addToCart;

  const [qty, setQty] = useState<number>(1);
  const [liked, setLiked] = useState<boolean>(false);
  const [justAdded, setJustAdded] = useState<boolean>(false);
  const [localCategoryMap, setLocalCategoryMap] = useState<
    Record<string, string>
  >({});
  const [offers, setOffers] = useState<OfferCardItem[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalCategoryMap(readLocalCategoryMap());

    const syncOffers = () => setOffers(readOffersFromStorage());
    syncOffers();

    window.addEventListener("storage", syncOffers);
    window.addEventListener("wafiran-offers-updated", syncOffers);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(OFFERS_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event?.data === "updated") syncOffers();
      };
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      window.removeEventListener("storage", syncOffers);
      window.removeEventListener("wafiran-offers-updated", syncOffers);
      bc?.close();
    };
  }, []);

  const productAny = product as any;
  const pid = String(productAny?.id ?? productAny?._id ?? "");
  const productName = String(productAny?.name ?? productAny?.title ?? "Product");
  const basePrice = Number(productAny?.price ?? 0);

  const categoryLabel = resolveCategoryLabel(productAny, localCategoryMap);
  const categorySlug =
    typeof productAny?.category === "object"
      ? productAny?.category?.slug
      : undefined;

  const activeOffer = useMemo(
    () => pickBestMatchingOffer(offers, categoryLabel, categorySlug),
    [offers, categoryLabel, categorySlug]
  );

  const offerPercent = extractOfferPercent(activeOffer);
  const offerDiscountPrice =
    offerPercent > 0 && basePrice > 0
      ? calculateDiscountedPrice(basePrice, offerPercent)
      : 0;

  const legacyDiscountNum = Number(productAny?.discountPrice);
  const hasLegacyDiscount =
    !Number.isNaN(legacyDiscountNum) &&
    legacyDiscountNum > 0 &&
    (basePrice <= 0 || legacyDiscountNum < basePrice);

  const hasDiscount =
    offerDiscountPrice > 0 && offerDiscountPrice < basePrice
      ? true
      : hasLegacyDiscount;

  const displayPrice =
    offerDiscountPrice > 0 && offerDiscountPrice < basePrice
      ? offerDiscountPrice
      : hasLegacyDiscount
      ? legacyDiscountNum
      : basePrice;

  const imgSrc =
    Array.isArray(productAny?.images) && productAny.images.length > 0
      ? productAny.images[0]
      : productAny?.image || "/logo.png";

  const detailsHref = pid
    ? `/products/${encodeURIComponent(pid)}`
    : "/products";

  const badgeLabel =
    productAny?.badge || (hasDiscount ? `${offerPercent || "Offer"}` : "New");

  const rawStock = productAny?.stock;
  const parsedStock = Number(rawStock);
  const hasStockField =
    rawStock !== undefined && rawStock !== null && !Number.isNaN(parsedStock);
  const maxStock = hasStockField ? Math.max(0, parsedStock) : 10;
  const isOutOfStock =
    productAny?.inStock === false || (hasStockField && maxStock <= 0);

  function handleDecrease() {
    setQty((prev) => (prev > 1 ? prev - 1 : 1));
  }

  function handleIncrease() {
    setQty((prev) => {
      if (hasStockField && prev >= maxStock) return prev;
      return prev + 1;
    });
  }

  function handleAddToCart() {
    if (isOutOfStock) return;

    const itemToAdd = {
      ...productAny,
      id: pid,
      _id: pid,
      name: productName,
      title: productName,
      price: basePrice > 0 ? basePrice : displayPrice,
      discountPrice: hasDiscount ? displayPrice : undefined,
      appliedOfferPercent: offerPercent > 0 ? offerPercent : undefined,
      images:
        Array.isArray(productAny?.images) && productAny.images.length > 0
          ? productAny.images
          : [imgSrc],
    };

    if (typeof addToCart === "function") {
      addToCart(itemToAdd, qty);
    }

    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(false), 1200);
  }

  return (
    <div className="group relative flex h-full w-full flex-col justify-between rounded-2xl border border-emerald-950/15 bg-white p-2 sm:p-3.5 shadow-[0_10px_26px_-8px_rgba(6,78,59,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-amber-400 hover:shadow-[0_22px_40px_-10px_rgba(6,78,59,0.28)] min-w-0">
      <div className="pointer-events-none absolute -top-2 -left-1.5 z-30">
        <CategoryOfferBadge
          categoryName={
            categoryLabel !== "ক্যাটাগরি নেই" ? categoryLabel : undefined
          }
          categorySlug={categorySlug}
        />
      </div>

      {/* Balanced height so cards don't stretch tall */}
      <div className="relative h-32 sm:h-[225px] lg:h-[245px] w-full shrink-0 overflow-hidden rounded-xl border border-emerald-950/10 bg-emerald-950/[0.04] mb-2 sm:mb-3 shadow-inner">
        <span className="absolute left-1.5 top-1.5 z-10 max-w-[60%] truncate rounded-full border border-amber-400/50 bg-emerald-950 px-2 py-0.5 text-[9px] sm:text-[11px] font-extrabold text-amber-300 shadow-md">
          {badgeLabel}
        </span>

        <button
          type="button"
          aria-label="পছন্দের তালিকায় রাখুন"
          onClick={() => setLiked((prev) => !prev)}
          className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-amber-400/40 bg-emerald-950/95 text-[11px] sm:text-sm text-amber-300 shadow-md transition-all duration-200 hover:scale-105 hover:bg-amber-400 hover:text-emerald-950 cursor-pointer"
        >
          {liked ? "♥" : "♡"}
        </button>

        <Link href={detailsHref} className="block h-full w-full overflow-hidden">
          <img
            src={imgSrc}
            alt={productName}
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-110"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/logo.png";
            }}
          />
        </Link>
      </div>

      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div>
          {/* 1) Category + Title in ONE line */}
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="inline-flex shrink-0 max-w-[46%] truncate items-center rounded-md border border-amber-400 bg-gradient-to-r from-amber-300 via-amber-200 to-amber-300 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-black text-emerald-950">
              {categoryLabel}
            </span>

            <Link href={detailsHref} className="min-w-0 flex-1 text-right">
              <h2 className="font-bold text-xs sm:text-sm leading-snug text-emerald-950 truncate transition-colors duration-200 group-hover:text-emerald-800">
                {productName}
              </h2>
            </Link>
          </div>

          {/* 2) Stock + Taka in ONE line */}
          <div className="mt-1.5 flex items-center justify-between gap-1.5 min-w-0">
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold ${
                isOutOfStock
                  ? "bg-red-50 text-red-700 border border-red-200/70"
                  : "bg-emerald-950/[0.06] text-emerald-900 border border-emerald-900/15"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  isOutOfStock ? "bg-red-600" : "bg-amber-500"
                }`}
              />
              <span className="whitespace-nowrap">
                {isOutOfStock
                  ? "Out"
                  : hasStockField
                  ? `Stock (${maxStock})`
                  : "In Stock"}
              </span>
            </span>

            <div className="flex items-baseline gap-1 shrink-0">
              <span className="text-xs sm:text-sm font-black text-emerald-950 whitespace-nowrap">
                ৳{Number(displayPrice).toLocaleString()}
              </span>
              {hasDiscount && (
                <span className="hidden sm:inline text-[10px] text-slate-400 line-through whitespace-nowrap">
                  ৳{Number(basePrice).toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 3) Taka + Qty (- 1 +) in ONE line, Add to Cart below */}
        <div className="mt-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-1.5 rounded-lg border border-emerald-950/15 bg-slate-50 px-1.5 py-1 min-w-0">
            <div className="flex items-baseline gap-1 min-w-0">
              <span className="text-xs sm:text-sm font-black text-emerald-950 truncate">
                ৳{Number(displayPrice * qty).toLocaleString()}
              </span>
              {hasDiscount && (
                <span className="hidden md:inline text-[10px] text-slate-400 line-through">
                  ৳{Number(basePrice * qty).toLocaleString()}
                </span>
              )}
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={handleDecrease}
                disabled={isOutOfStock || qty <= 1}
                className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded bg-white border border-emerald-950/15 text-xs sm:text-sm font-bold text-emerald-950 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
              >
                −
              </button>
              <span className="min-w-[1.25rem] text-center text-[11px] sm:text-xs font-black text-emerald-950">
                {qty}
              </span>
              <button
                type="button"
                onClick={handleIncrease}
                disabled={isOutOfStock}
                className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded bg-white border border-emerald-950/15 text-xs sm:text-sm font-bold text-emerald-950 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className="w-full whitespace-nowrap rounded-lg sm:rounded-xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 py-1.5 sm:py-2 px-2 text-[11px] sm:text-sm font-extrabold text-amber-300 border border-amber-400/40 shadow-sm transition-all duration-200 hover:from-amber-400 hover:to-amber-300 hover:text-emerald-950 disabled:bg-slate-300 disabled:text-slate-600 disabled:border-transparent cursor-pointer"
          >
            {isOutOfStock
              ? "Out of Stock"
              : justAdded
              ? "Added ✓"
              : "Add to Cart"}
          </button>
        </div>
      </div>
    </div>
  );
}