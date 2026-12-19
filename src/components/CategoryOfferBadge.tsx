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

  const label =
    activeOffer.badge ||
    (activeOffer.discountPercent
      ? `${activeOffer.discountPercent}% অফার`
      : "অফার");

  return (
    <span className="pointer-events-none absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-1 text-[10px] sm:text-[11px] font-black text-white shadow-md ring-2 ring-white/90 animate-pulse">
      <span>✦</span>
      <span>{label}</span>
    </span>
  );
}