"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  getActiveOfferForCategory,
  OfferCardItem,
  readOffersFromStorage,
} from "@/lib/offers";

export default function CategoryOfferBadge({
  categoryName,
  categorySlug,
}: {
  categoryName?: string;
  categorySlug?: string;
}) {
  const [offers, setOffers] = useState<OfferCardItem[]>([]);

  useEffect(() => {
    const sync = () => setOffers(readOffersFromStorage());
    sync();

    window.addEventListener("storage", sync);
    window.addEventListener("wafiran-offers-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("wafiran-offers-updated", sync);
    };
  }, []);

  const activeOffer = useMemo(
    () => getActiveOfferForCategory(offers, categoryName, categorySlug),
    [offers, categoryName, categorySlug]
  );

  if (!activeOffer) return null;

  const label = activeOffer.discountPercent
    ? `${activeOffer.discountPercent}%`
    : activeOffer.badge || "অফার";

  return (
    <>
      <style jsx>{`
        @keyframes wafiranCornerRock {
          0%,
          100% {
            transform: translateY(0px) rotate(0deg) scale(1);
          }
          50% {
            transform: translateY(-1.5px) rotate(-3deg) scale(1.06);
          }
        }
        .wafiran-corner-offer {
          animation: wafiranCornerRock 1.8s ease-in-out infinite;
        }
      `}</style>

      <span
        title={activeOffer.badge || activeOffer.title || label}
        className="wafiran-corner-offer pointer-events-none absolute top-0 right-0 z-20 inline-flex items-center gap-0.5 rounded-bl-lg rounded-tr-xl bg-red-600 px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wide text-white shadow-sm ring-1 ring-white/80"
      >
        <span>✦</span>
        <span>{label}</span>
      </span>
    </>
  );
}