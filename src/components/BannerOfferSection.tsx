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

const SPARK_DOTS = [
  { top: "-6px", left: "12%", delay: "0s", size: "h-2.5 w-2.5" },
  { top: "18%", right: "-6px", delay: "0.35s", size: "h-2 w-2" },
  { bottom: "14%", left: "-6px", delay: "0.7s", size: "h-2.5 w-2.5" },
  { bottom: "-6px", right: "18%", delay: "1.05s", size: "h-2 w-2" },
  { top: "48%", left: "-7px", delay: "1.4s", size: "h-1.5 w-1.5" },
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
      return diff || leftOffer || null;
    }
    return leftOffer || null;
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
    const badgeText = pct > 0 ? `${pct}% ছাড়` : offer.badge || "অফার";
    const countdown = nowTick ? getOfferCountdown(offer, nowTick) : null;

    return (
      <div className="relative group">
        {/* Animated fireworks / spark glow around offer card */}
        <style jsx>{`
          @keyframes wafiranSpark {
            0%,
            100% {
              transform: scale(0.4) rotate(0deg);
              opacity: 0.15;
            }
            50% {
              transform: scale(1.45) rotate(45deg);
              opacity: 1;
            }
          }
          .wafiran-spark {
            animation: wafiranSpark 1.8s ease-in-out infinite;
          }
        `}</style>

        <div className="pointer-events-none absolute -inset-1 rounded-2xl bg-gradient-to-r from-amber-400/35 via-yellow-200/30 to-emerald-400/35 blur-md opacity-80 group-hover:opacity-100 transition" />

        {SPARK_DOTS.map((dot, idx) => (
          <span
            key={idx}
            style={{
              top: dot.top,
              right: dot.right,
              bottom: dot.bottom,
              left: dot.left,
              animationDelay: dot.delay,
            }}
            className={`wafiran-spark pointer-events-none absolute z-20 ${dot.size} rounded-full bg-amber-300 shadow-[0_0_10px_2px_rgba(251,191,36,0.95)]`}
          />
        ))}

        <aside className="relative z-10 flex h-full min-h-[210px] lg:min-h-[320px] flex-col justify-between rounded-2xl border border-amber-300/80 bg-gradient-to-b from-emerald-950 via-[#072b22] to-emerald-950 p-3 text-white shadow-[0_12px_28px_-10px_rgba(2,44,34,0.85)]">
          <div className="space-y-2">
            {/* Top corner badge + timer */}
            <div className="flex items-center justify-between gap-1">
              <span className="rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-black text-white shadow">
                ✦ {badgeText}
              </span>
              {countdown && !countdown.expired && countdown.shortLabel && (
                <span className="rounded-md border border-amber-300/50 bg-emerald-900/90 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-300">
                  {countdown.shortLabel}
                </span>
              )}
            </div>

            {/* Title & Subtitle */}
            <div className="space-y-1">
              <p className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                {side === "LEFT" ? "⚡ Live Offer" : "✨ Hot Deal"}
              </p>
              <h3 className="text-sm font-black leading-snug text-white line-clamp-2">
                {offer.title}
              </h3>
              <p className="text-[11px] text-white/80 leading-snug line-clamp-2">
                {offer.subtitle || "COD: ময়মনসিংহ ৳৬০ • বাইরে ৳১২০"}
              </p>
            </div>
          </div>

          <div className="pt-2.5 space-y-1.5">
            <button
              type="button"
              onClick={() => handleOpenCategory(offer.categorySlug)}
              className="w-full rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 py-1.5 text-[11px] font-black text-emerald-950 shadow hover:brightness-105 transition cursor-pointer"
            >
              দেখুন →
            </button>
            <Link
              href="/orders"
              className="block text-center text-[10px] font-bold text-amber-200/90 hover:text-amber-300"
            >
              ট্র্যাক অর্ডার
            </Link>
          </div>
        </aside>
      </div>
    );
  }

  const hasLeft = Boolean(leftOffer);
  const hasRight = Boolean(rightOffer);

  if (!hasLeft && !hasRight) {
    return <div className="mt-1.5 sm:mt-2 w-full">{children}</div>;
  }

  return (
    <div className="mt-1.5 sm:mt-2 flex flex-col lg:flex-row items-stretch gap-2.5">
      {/* Banner first on mobile, center on desktop */}
      <div className="order-1 lg:order-2 min-w-0 flex-1">{children}</div>

      {/* Left Offer (~2 inch width on desktop, below banner on mobile) */}
      {hasLeft && (
        <div className="order-2 lg:order-1 grid grid-cols-2 gap-2.5 lg:block lg:w-[192px] lg:shrink-0">
          {renderOfferCard(leftOffer, "LEFT")}
          {hasRight && (
            <div className="lg:hidden">
              {renderOfferCard(rightOffer, "RIGHT")}
            </div>
          )}
        </div>
      )}

      {/* Right Offer (~2 inch width on desktop) */}
      {hasRight && (
        <div className="hidden lg:block order-3 lg:w-[192px] lg:shrink-0">
          {renderOfferCard(rightOffer, "RIGHT")}
        </div>
      )}
    </div>
  );
}