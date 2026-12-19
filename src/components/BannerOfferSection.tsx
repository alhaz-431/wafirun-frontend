"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  getActiveOffersForPosition,
  getOfferCountdown,
  getOfferDiscountPercent,
  OfferCardItem,
  readOffersFromStorage,
} from "@/lib/offers";

interface BannerOfferSectionProps {
  children: React.ReactNode;
  onSelectCategory?: (category: string) => void;
}

function getOfferBadgeLabel(offer: OfferCardItem): string {
  const percent = getOfferDiscountPercent(offer);
  if (percent > 0) return `${percent}% ছাড়`;
  return offer.badge || "অফার";
}

function pickOffersForPos(
  offers: OfferCardItem[],
  pos: "LEFT" | "RIGHT" | "BOTH" | "POPUP",
  nowTick: Date | null
): OfferCardItem[] {
  if (!Array.isArray(offers) || offers.length === 0) return [];
  if (nowTick) {
    const active = getActiveOffersForPosition(offers, pos, nowTick);
    if (active.length > 0) return active;
  }
  return offers.filter(
    (o) => (o as any)?.isActive !== false && o?.position === pos
  );
}

function SideOfferCard({
  offer,
  side,
  nowTick,
  compact = false,
  onSelectCategory,
}: {
  offer: OfferCardItem;
  side: "LEFT" | "RIGHT";
  nowTick: Date | null;
  compact?: boolean;
  onSelectCategory?: (category: string) => void;
}) {
  const badgeText = getOfferBadgeLabel(offer);
  const countdown = nowTick ? getOfferCountdown(offer, nowTick) : null;

  return (
    <div
      className={`${
        side === "LEFT"
          ? "wafiran-offer-float-left"
          : "wafiran-offer-float-right"
      } rounded-xl border border-amber-400/70 bg-white shadow-[0_8px_20px_-8px_rgba(6,78,59,0.22)] flex flex-col justify-between min-w-0 ${
        compact ? "p-2 gap-1" : "p-3 gap-2"
      }`}
    >
      <div className={compact ? "space-y-1" : "space-y-1.5"}>
        <div className="flex items-center justify-between gap-1 flex-wrap">
          <span className="inline-flex rounded-full bg-red-600 px-2 py-0.5 text-[9.5px] font-black text-white">
            {badgeText}
          </span>
          {countdown && !countdown.expired && countdown.shortLabel && (
            <span className="inline-flex rounded-full bg-amber-100 border border-amber-400/60 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-950">
              ⏱ {countdown.shortLabel}
            </span>
          )}
        </div>

        <h3
          className={`${
            compact ? "text-xs" : "text-sm"
          } font-black text-emerald-950 leading-snug line-clamp-2`}
        >
          ✦ {offer.title}
        </h3>

        {offer.subtitle && !compact && (
          <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
            {offer.subtitle}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          if (offer.categorySlug && onSelectCategory) {
            onSelectCategory(offer.categorySlug);
          }
        }}
        className={`w-full rounded-lg bg-emerald-950 text-amber-300 font-extrabold hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer truncate ${
          compact ? "px-2 py-1 text-[10px]" : "px-2.5 py-1.5 text-[11px]"
        }`}
      >
        {offer.ctaLabel || "দেখুন →"}
      </button>
    </div>
  );
}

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

    const interval = setInterval(() => setNowTick(new Date()), 1000);
    window.addEventListener("storage", sync);
    window.addEventListener("wafiran-offers-updated", sync);

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", sync);
      window.removeEventListener("wafiran-offers-updated", sync);
    };
  }, []);

  const { leftOffer, rightOffer, cornerOffer } = useMemo(() => {
    const bothList = pickOffersForPos(offers, "BOTH", nowTick);
    const leftList = pickOffersForPos(offers, "LEFT", nowTick);
    const rightList = pickOffersForPos(offers, "RIGHT", nowTick);
    const popupList = pickOffersForPos(offers, "POPUP", nowTick);

    const resolvedLeft = bothList[0] || leftList[0] || null;
    const resolvedRight = bothList[0] || rightList[0] || null;
    const resolvedCorner = resolvedLeft || resolvedRight || popupList[0] || null;

    return {
      leftOffer: resolvedLeft,
      rightOffer: resolvedRight,
      cornerOffer: resolvedCorner,
    };
  }, [offers, nowTick]);

  const belowBannerCards = useMemo(() => {
    const list: Array<{ offer: OfferCardItem; side: "LEFT" | "RIGHT" }> = [];
    if (leftOffer) list.push({ offer: leftOffer, side: "LEFT" });
    if (rightOffer) list.push({ offer: rightOffer, side: "RIGHT" });
    return list;
  }, [leftOffer, rightOffer]);

  const cornerCountdown =
    cornerOffer && nowTick ? getOfferCountdown(cornerOffer, nowTick) : null;

  return (
    <section className="mx-auto w-full max-w-[1600px] px-2 sm:px-4 pt-1">
      <style jsx>{`
        @keyframes wafiranSideFloatLeft {
          0%,
          100% {
            transform: translateY(0px) rotate(-0.6deg);
          }
          50% {
            transform: translateY(-4px) rotate(0.6deg);
          }
        }
        @keyframes wafiranSideFloatRight {
          0%,
          100% {
            transform: translateY(0px) rotate(0.6deg);
          }
          50% {
            transform: translateY(-4px) rotate(-0.6deg);
          }
        }
        @keyframes wafiranCornerPulse {
          0%,
          100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-2px) scale(1.03);
          }
        }
        .wafiran-offer-float-left {
          animation: wafiranSideFloatLeft 3.2s ease-in-out infinite;
        }
        .wafiran-offer-float-right {
          animation: wafiranSideFloatRight 3.2s ease-in-out infinite 0.6s;
        }
        .wafiran-banner-corner-offer {
          animation: wafiranCornerPulse 2.2s ease-in-out infinite;
        }
      `}</style>

      <div className="grid grid-cols-1 lg:grid-cols-12 items-start gap-2">
        <div className="hidden lg:block lg:col-span-2 min-w-0">
          {leftOffer ? (
            <SideOfferCard
              offer={leftOffer}
              side="LEFT"
              nowTick={nowTick}
              onSelectCategory={onSelectCategory}
            />
          ) : null}
        </div>

        <div
          className={`relative min-w-0 overflow-hidden rounded-2xl ${
            leftOffer && rightOffer
              ? "lg:col-span-8"
              : leftOffer || rightOffer
              ? "lg:col-span-10"
              : "lg:col-span-12"
          }`}
        >
          {cornerOffer && (
            <button
              type="button"
              onClick={() => {
                if (cornerOffer.categorySlug && onSelectCategory) {
                  onSelectCategory(cornerOffer.categorySlug);
                }
              }}
              className="wafiran-banner-corner-offer absolute top-2 left-2 z-20 inline-flex items-center gap-1.5 rounded-xl border border-amber-300/80 bg-red-600/95 px-2.5 py-1 text-[10px] sm:text-xs font-black text-white shadow-lg cursor-pointer"
            >
              <span>✦</span>
              <span>{getOfferBadgeLabel(cornerOffer)}</span>
              <span className="hidden sm:inline text-amber-200">
                • {cornerOffer.title}
              </span>
              {cornerCountdown &&
                !cornerCountdown.expired &&
                cornerCountdown.shortLabel && (
                  <span className="rounded bg-emerald-950/85 px-1.5 py-0.5 text-[9px] text-amber-300">
                    {cornerCountdown.shortLabel}
                  </span>
                )}
            </button>
          )}

          {children}
        </div>

        <div className="hidden lg:block lg:col-span-2 min-w-0">
          {rightOffer ? (
            <SideOfferCard
              offer={rightOffer}
              side="RIGHT"
              nowTick={nowTick}
              onSelectCategory={onSelectCategory}
            />
          ) : null}
        </div>
      </div>

      {belowBannerCards.length > 0 && (
        <div
          className={`lg:hidden mt-2 grid gap-2 ${
            belowBannerCards.length > 1 ? "grid-cols-2" : "grid-cols-1"
          }`}
        >
          {belowBannerCards.map(({ offer, side }) => (
            <SideOfferCard
              key={`${offer.id}-${side}`}
              offer={offer}
              side={side}
              nowTick={nowTick}
              compact
              onSelectCategory={onSelectCategory}
            />
          ))}
        </div>
      )}
    </section>
  );
}