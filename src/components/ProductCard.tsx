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

  const hasOfferHighlight = Boolean(activeOffer) || hasDiscount;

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
    productAny?.badge ||
    (hasDiscount ? `${offerPercent ? `-${offerPercent}%` : "Offer"}` : "New");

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
    <div
      className={`group relative flex h-full w-full flex-col justify-between rounded-xl border bg-white p-1.5 sm:p-2 transition-all duration-300 hover:-translate-y-0.5 min-w-0 ${
        hasOfferHighlight
          ? "offer-card-glow border-amber-400 shadow-[0_0_22px_rgba(251,191,36,0.42)]"
          : "border-emerald-950/15 shadow-[0_8px_20px_-10px_rgba(6,78,59,0.16)] hover:border-amber-400 hover:shadow-[0_18px_32px_-12px_rgba(6,78,59,0.26)]"
      }`}
    >
      <style jsx>{`
        @keyframes offerGlowPulse {
          0%,
          100% {
            box-shadow: 0 0 12px rgba(251, 191, 36, 0.35),
              0 0 24px rgba(245, 158, 11, 0.18);
          }
          50% {
            box-shadow: 0 0 22px rgba(251, 191, 36, 0.8),
              0 0 38px rgba(244, 63, 94, 0.35);
          }
        }
        @keyframes offerSweep {
          0% {
            transform: translateX(-140%) skewX(-18deg);
          }
          55%,
          100% {
            transform: translateX(260%) skewX(-18deg);
          }
        }
        .offer-card-glow {
          animation: offerGlowPulse 2s ease-in-out infinite;
        }
        .offer-shimmer-beam {
          animation: offerSweep 2.6s ease-in-out infinite;
        }
      `}</style>

      {hasOfferHighlight && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-xl"
        >
          <div className="offer-shimmer-beam h-full w-1/2 bg-gradient-to-r from-transparent via-amber-200/45 to-transparent" />
        </div>
      )}

      <div className="pointer-events-none absolute -top-1.5 -left-1 z-30">
        <CategoryOfferBadge
          categoryName={
            categoryLabel !== "ক্যাটাগরি নেই" ? categoryLabel : undefined
          }
          categorySlug={categorySlug}
        />
      </div>

      {/* Edge-to-edge Product Image */}
      <div className="relative aspect-[4/4.3] w-full shrink-0 overflow-hidden rounded-lg border border-emerald-950/10 bg-emerald-950/[0.03] mb-1.5 sm:mb-2">
        <span
          className={`absolute left-1.5 top-1.5 z-30 max-w-[65%] truncate rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold shadow ${
            hasOfferHighlight
              ? "bg-rose-600 text-white border border-amber-300 animate-pulse"
              : "bg-emerald-950/90 text-amber-300 border border-amber-400/40"
          }`}
        >
          {badgeLabel}
        </span>

        <button
          type="button"
          aria-label="পছন্দের তালিকায় রাখুন"
          onClick={() => setLiked((prev) => !prev)}
          className="absolute right-1.5 top-1.5 z-30 flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full border border-amber-400/40 bg-emerald-950/90 text-[11px] sm:text-xs text-amber-300 transition-all duration-200 hover:bg-amber-400 hover:text-emerald-950 cursor-pointer"
        >
          {liked ? "♥" : "♡"}
        </button>

        <Link href={detailsHref} className="block h-full w-full overflow-hidden">
          <img
            src={imgSrc}
            alt={productName}
            className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/logo.png";
            }}
          />
        </Link>
      </div>

      <div className="relative z-30 flex flex-1 flex-col justify-between min-w-0 px-0.5">
        <div className="space-y-1 min-w-0">
          <Link href={detailsHref} className="block min-w-0">
            <h2 className="font-bold text-[11px] sm:text-[13px] leading-snug text-emerald-950 truncate transition-colors duration-200 group-hover:text-emerald-800">
              {productName}
            </h2>
          </Link>

          <div className="flex items-center justify-between gap-1 min-w-0">
            <div className="flex items-baseline gap-1 shrink-0">
              <span className="text-xs sm:text-sm font-black text-emerald-950 whitespace-nowrap">
                ৳{Number(displayPrice).toLocaleString()}
              </span>
              {hasDiscount && (
                <span className="text-[9px] sm:text-[11px] text-slate-400 line-through whitespace-nowrap">
                  ৳{Number(basePrice).toLocaleString()}
                </span>
              )}
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold ${
                isOutOfStock
                  ? "bg-red-50 text-red-700"
                  : "bg-emerald-950/[0.05] text-emerald-900"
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

        <div className="mt-2">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className="w-full whitespace-nowrap rounded-lg bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 py-1.5 px-2 text-[11px] sm:text-xs font-extrabold text-amber-300 border border-amber-400/40 transition-all duration-200 hover:from-amber-400 hover:to-amber-300 hover:text-emerald-950 disabled:bg-slate-300 disabled:text-slate-600 disabled:border-transparent cursor-pointer"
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