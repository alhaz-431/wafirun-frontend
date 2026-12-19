"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  getActiveOffersForPosition,
  getOfferCountdown,
  getOfferDiscountPercent,
  OfferCardItem,
  readOffersFromStorage,
} from "@/lib/offers";

interface SpecialDiscountBannerProps {
  onSelectCategory?: (slug: string) => void;
}

export default function SpecialDiscountBanner({
  onSelectCategory,
}: SpecialDiscountBannerProps) {
  const [offers, setOffers] = useState<OfferCardItem[]>([]);
  const [nowTick, setNowTick] = useState<Date | null>(null);

  useEffect(() => {
    const sync = () => {
      setOffers(readOffersFromStorage());
      setNowTick(new Date());
    };
    sync();

    const interval = setInterval(() => setNowTick(new Date()), 1000);
    window.addEventListener("storage", sync);
    window.addEventListener("wafiran-offers-updated", sync);

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", sync);
      window.removeEventListener("wafiran-offers-updated", sync);
    };
  }, []);

  const activeOffer = useMemo(() => {
    if (!Array.isArray(offers) || offers.length === 0) return null;

    const pool = nowTick
      ? [
          ...getActiveOffersForPosition(offers, "BOTH", nowTick),
          ...getActiveOffersForPosition(offers, "LEFT", nowTick),
          ...getActiveOffersForPosition(offers, "RIGHT", nowTick),
          ...getActiveOffersForPosition(offers, "POPUP", nowTick),
        ]
      : offers.filter((o) => (o as any)?.isActive !== false);

    if (pool.length === 0) return null;

    return [...pool].sort(
      (a, b) => getOfferDiscountPercent(b) - getOfferDiscountPercent(a)
    )[0];
  }, [offers, nowTick]);

  if (!activeOffer) return null;

  const discountPct = getOfferDiscountPercent(activeOffer);
  const tagText = discountPct > 0 ? `${discountPct}%` : activeOffer.badge || "OFFER";
  const countdown = nowTick ? getOfferCountdown(activeOffer, nowTick) : null;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-amber-400/65 bg-gradient-to-r from-[#041f18] via-emerald-900 to-[#041f18] px-4 py-3 sm:px-6 sm:py-4 text-white shadow-[0_12px_30px_-10px_rgba(2,44,34,0.75)]">
      {/* Subtle gold ribbon glow */}
      <div className="pointer-events-none absolute -left-10 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-amber-400/20 blur-2xl" />
      <div className="pointer-events-none absolute -right-10 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-amber-400/20 blur-2xl" />

      <div className="relative flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-5">
        {/* Left Gold Discount Tag */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="shrink-0 -rotate-6 rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 px-3 py-1.5 text-center text-emerald-950 shadow-md">
            <p className="text-[9px] font-black uppercase leading-none tracking-wider">
              UP TO
            </p>
            <p className="text-lg sm:text-xl font-black leading-tight">
              {tagText}
            </p>
            <p className="text-[9px] font-black uppercase leading-none tracking-wider">
              OFF
            </p>
          </div>

          {/* Center Title & Subtitle */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-2xl font-black italic tracking-wide text-amber-200 truncate">
                {activeOffer.title}
              </h2>
              {countdown && !countdown.expired && countdown.shortLabel && (
                <span className="rounded-full border border-amber-300/60 bg-emerald-950/75 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                  ⏱ {countdown.shortLabel}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm font-medium text-emerald-100/90 line-clamp-1">
              {activeOffer.subtitle ||
                "Don't Miss This Amazing Offer! • সীমিত সময়ের বিশেষ ছাড়"}
            </p>
          </div>
        </div>

        {/* Right Shop Now Button */}
        <button
          type="button"
          onClick={() => {
            if (activeOffer.categorySlug && onSelectCategory) {
              onSelectCategory(activeOffer.categorySlug);
              const el = document.getElementById("categories");
              el?.scrollIntoView({ behavior: "smooth" });
            } else {
              const el = document.getElementById("products");
              el?.scrollIntoView({ behavior: "smooth" });
            }
          }}
          className="shrink-0 rounded-full border border-amber-200/80 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-5 py-2 text-xs sm:text-sm font-black text-emerald-950 shadow-md hover:brightness-105 transition cursor-pointer"
        >
          Shop Now →
        </button>
      </div>
    </section>
  );
}