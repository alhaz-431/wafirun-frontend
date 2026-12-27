"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Product } from "@/types";
import { useStore } from "@/context/StoreContext";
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

  if (pid && localMap[`id:${pid}`]) return localMap[`id:${pid}`];
  if (pname && localMap[`name:${pname}`]) return localMap[`name:${pname}`];

  return "";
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
      categoryLabel ? toSlug(categoryLabel) : "",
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

  const hasOfferDiscount =
    offerDiscountPrice > 0 && offerDiscountPrice < basePrice;
  const hasDiscount = hasOfferDiscount || hasLegacyDiscount;

  const displayPrice = hasOfferDiscount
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

  const singleBadgeLabel = hasOfferDiscount
    ? `-${offerPercent}%`
    : hasLegacyDiscount && basePrice > 0
    ? `-${Math.round(((basePrice - legacyDiscountNum) / basePrice) * 100)}%`
    : activeOffer?.badge || productAny?.badge || "New";

  const rawStock = productAny?.stock;
  const parsedStock = Number(rawStock);
  const hasStockField =
    rawStock !== undefined && rawStock !== null && !Number.isNaN(parsedStock);
  const maxStock = hasStockField ? Math.max(0, parsedStock) : 10;
  const isOutOfStock =
    productAny?.inStock === false || (hasStockField && maxStock <= 0);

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
      addToCart(itemToAdd, 1);
    }

    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(false), 1200);
  }

  return (
    <article
      className={`group relative flex h-full w-full flex-col justify-between rounded-2xl border bg-white p-2 sm:p-2.5 transition-all duration-200 hover:-translate-y-0.5 min-w-0 ${
        hasDiscount
          ? "border-amber-400/90 shadow-[0_8px_22px_-12px_rgba(217,119,6,0.35)]"
          : "border-emerald-950/15 shadow-[0_8px_20px_-12px_rgba(6,78,59,0.18)] hover:border-amber-400"
      }`}
    >
      {/* Product Image */}
      <div className="relative aspect-[4/4.2] w-full shrink-0 overflow-hidden rounded-xl border border-emerald-950/10 bg-emerald-950/[0.03] mb-2">
        <span
          className={`absolute left-2 top-2 z-20 max-w-[65%] truncate rounded-md px-2 py-0.5 text-[10px] font-extrabold shadow-xs ${
            hasDiscount
              ? "bg-rose-600 text-white border border-amber-200/80"
              : "bg-emerald-950/90 text-amber-300 border border-amber-400/40"
          }`}
        >
          {singleBadgeLabel}
        </span>

        <button
          type="button"
          aria-label="পছন্দের তালিকায় রাখুন"
          onClick={() => setLiked((prev) => !prev)}
          className="absolute right-2 top-2 z-20 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-400/40 bg-emerald-950/90 text-xs text-amber-300 transition hover:bg-amber-400 hover:text-emerald-950 cursor-pointer"
        >
          {liked ? "♥" : "♡"}
        </button>

        <Link href={detailsHref} className="block h-full w-full overflow-hidden">
          <img
            src={imgSrc}
            alt={productName}
            className="h-full w-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/logo.png";
            }}
          />
        </Link>
      </div>

      {/* Details & CTA */}
      <div className="flex flex-1 flex-col justify-between min-w-0 px-0.5">
        <div className="space-y-1 min-w-0">
          {categoryLabel && (
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 truncate">
              {categoryLabel}
            </p>
          )}

          <Link href={detailsHref} className="block min-w-0">
            <h3 className="font-bold text-xs sm:text-[13.5px] leading-snug text-emerald-950 truncate transition-colors group-hover:text-emerald-800">
              {productName}
            </h3>
          </Link>

          <div className="flex items-center justify-between gap-1.5 pt-0.5 min-w-0">
            <div className="flex items-baseline gap-1.5 shrink-0">
              <span className="text-sm font-black text-emerald-950 whitespace-nowrap">
                ৳{Number(displayPrice).toLocaleString()}
              </span>
              {hasDiscount && basePrice > 0 && (
                <span className="text-[10px] sm:text-[11px] text-slate-400 line-through whitespace-nowrap">
                  ৳{Number(basePrice).toLocaleString()}
                </span>
              )}
            </div>

            <span
              className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                isOutOfStock
                  ? "bg-rose-50 text-rose-700"
                  : "bg-emerald-50 text-emerald-900"
              }`}
            >
              {isOutOfStock
                ? "Out"
                : hasStockField
                ? `Stock (${maxStock})`
                : "In Stock"}
            </span>
          </div>
        </div>

        <div className="mt-2.5">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className="w-full whitespace-nowrap rounded-xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 py-2 px-2.5 text-xs font-extrabold text-amber-300 border border-amber-400/40 transition hover:from-amber-400 hover:to-amber-300 hover:text-emerald-950 disabled:bg-slate-300 disabled:text-slate-600 disabled:border-transparent cursor-pointer"
          >
            {isOutOfStock
              ? "Out of Stock"
              : justAdded
              ? "Added ✓"
              : "Add to Cart"}
          </button>
        </div>
      </div>
    </article>
  );
}