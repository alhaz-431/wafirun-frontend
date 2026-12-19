"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getActiveOffersForPosition,
  getOfferCountdown,
  getOfferDiscountPercent,
  OfferCardItem,
  readOffersFromStorage,
} from "@/lib/offers";

interface BannerOfferSectionProps {
  children: React.ReactNode;
  onSelectCategory?: (slug: string) => void;
}

const QUICK_PICKS = [
  { label: "Combo Pack", slug: "combo-pack" },
  { label: "Winter Collection", slug: "winter-collection" },
  { label: "T-shirt", slug: "t-shirt" },
];

export default function BannerOfferSection({
  children,
  onSelectCategory,
}: BannerOfferSectionProps) {
  const [offers, setOffers] = useState<OfferCardItem[]>([]);
  const [nowTick, setNowTick] = useState<Date | null>(null);

  useEffect(() => {
    const sync = () => {
      setOffers(readOffersFromStorage());
      setNowTick(new Date());
    };
    sync();

    const timer = setInterval(() => setNowTick(new Date()), 1000);
    window.addEventListener("storage", sync);
    window.addEventListener("wafiran-offers-updated", sync);

    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
      window.removeEventListener("wafiran-offers-updated", sync);
    };
  }, []);

  const leftOffer = useMemo(() => {
    if (!offers.length) return null;
    const pool = nowTick
      ? [
          ...getActiveOffersForPosition(offers, "LEFT", nowTick),
          ...getActiveOffersForPosition(offers, "BOTH", nowTick),
        ]
      : offers.filter((o) => (o as any)?.isActive !== false);
    return pool[0] || offers[0] || null;
  }, [offers, nowTick]);

  const rightOffer = useMemo(() => {
    if (!offers.length) return null;
    const pool = nowTick
      ? [
          ...getActiveOffersForPosition(offers, "RIGHT", nowTick),
          ...getActiveOffersForPosition(offers, "BOTH", nowTick),
        ]
      : [];
    if (pool.length > 0) {
      const diff = pool.find((o) => o.id !== leftOffer?.id);
      return diff || (leftOffer?.position === "BOTH" ? leftOffer : null);
    }
    return null;
  }, [offers, nowTick, leftOffer]);

  function handleOpenCategory(slug?: string) {
    if (slug && onSelectCategory) {
      onSelectCategory(slug);
      document
        .getElementById("categories")
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  }

  function renderOfferCard(
    offer: OfferCardItem | null,
    side: "LEFT" | "RIGHT"
  ) {
    if (!offer) return null;

    const pct = getOfferDiscountPercent(offer);
    const badgeText = pct > 0 ? `${pct}% ছাড়` : offer.badge || "বিশেষ অফার";
    const countdown = nowTick ? getOfferCountdown(offer, nowTick) : null;

    return (
      <aside className="flex h-full min-h-[260px] lg:min-h-[340px] flex-col justify-between rounded-2xl border border-amber-400/60 bg-gradient-to-b from-emerald-950 via-[#072b22] to-emerald-950 p-4 text-white shadow-[0_14px_32px_-12px_rgba(2,44,34,0.75)]">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-red-600 px-3 py-1 text-[11px] font-black text-white shadow">
              {badgeText}
            </span>
            {countdown && !countdown.expired && countdown.shortLabel && (
              <span className="rounded-full border border-amber-300/50 bg-emerald-900/80 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                ⏱ {countdown.shortLabel}
              </span>
            )}
          </div>

          <div className="space-y-1.5 pt-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              ✦ {side === "LEFT" ? "Flash Offer" : "Featured Deal"}
            </p>
            <h3 className="text-xl font-black leading-snug text-white">
              {offer.title}
            </h3>
            <p className="text-xs text-emerald-100/85 leading-relaxed">
              {offer.subtitle ||
                "নির্বাচিত কালেকশনে বিশেষ মূল্যছাড়ে ক্যাশ অন ডেলিভারি।"}
            </p>
          </div>

          <div className="rounded-xl border border-amber-400/25 bg-emerald-950/70 p-2.5 text-[11px] space-y-1 text-emerald-100">
            <p className="font-bold text-amber-200">✓ Cash on Delivery</p>
            <p>ময়মনসিংহ ৳৬০ • বাইরে ৳১২০</p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90">
              দ্রুত দেখুন
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PICKS.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => handleOpenCategory(item.slug)}
                  className="rounded-lg border border-amber-400/35 bg-emerald-900/70 px-2.5 py-1 text-[11px] font-bold text-amber-100 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 space-y-2">
          <button
            type="button"
            onClick={() => handleOpenCategory(offer.categorySlug)}
            className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 py-2.5 text-xs font-black text-emerald-950 shadow hover:brightness-105 transition cursor-pointer"
          >
            কালেকশন দেখুন →
          </button>
          <Link
            href="/orders"
            className="block text-center text-[11px] font-bold text-amber-200/85 hover:text-amber-300"
          >
            অর্ডার ট্র্যাক করুন
          </Link>
        </div>
      </aside>
    );
  }

  const hasLeft = Boolean(leftOffer);
  const hasRight = Boolean(rightOffer);

  if (!hasLeft && !hasRight) {
    return <div className="w-full">{children}</div>;
  }

  const gridColsClass =
    hasLeft && hasRight
      ? "lg:grid-cols-[260px_minmax(0,1fr)_260px]"
      : hasLeft
      ? "lg:grid-cols-[280px_minmax(0,1fr)]"
      : "lg:grid-cols-[minmax(0,1fr)_280px]";

  return (
    <div className={`grid grid-cols-1 gap-3 items-stretch ${gridColsClass}`}>
      {hasLeft && renderOfferCard(leftOffer, "LEFT")}
      <div className="min-w-0 h-full">{children}</div>
      {hasRight && renderOfferCard(rightOffer, "RIGHT")}
    </div>
  );
}