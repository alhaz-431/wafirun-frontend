"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  dismissPopupOfferInSession,
  getActiveOffersForPosition,
  OfferCardItem,
  readDismissedPopupIds,
  readOffersFromStorage,
} from "@/lib/offers";

export interface OfferPopupModalProps {
  onSelectCategory?: (category: string) => void;
}

export default function OfferPopupModal({
  onSelectCategory,
}: OfferPopupModalProps) {
  const [offers, setOffers] = useState<OfferCardItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setOffers(readOffersFromStorage());
      setDismissedIds(readDismissedPopupIds());
    };
    sync();

    window.addEventListener("storage", sync);
    window.addEventListener("wafiran-offers-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("wafiran-offers-updated", sync);
    };
  }, []);

  const activePopup = useMemo(() => {
    const list = getActiveOffersForPosition(offers, "POPUP");
    return list.find((item) => !dismissedIds.includes(item.id)) || null;
  }, [offers, dismissedIds]);

  useEffect(() => {
    setIsOpen(Boolean(activePopup));
  }, [activePopup]);

  const handleClose = useCallback(() => {
    if (activePopup) {
      dismissPopupOfferInSession(activePopup.id);
      setDismissedIds((prev) => Array.from(new Set([...prev, activePopup.id])));
    }
    setIsOpen(false);
  }, [activePopup]);

  useEffect(() => {
    if (!isOpen || !activePopup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, activePopup, handleClose]);

  function handleAction() {
    if (activePopup?.categorySlug && onSelectCategory) {
      onSelectCategory(activePopup.categorySlug);
    }
    handleClose();
  }

  if (!isOpen || !activePopup) return null;

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={activePopup.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-amber-400/70 bg-white shadow-2xl"
      >
        {/* Top Emerald & Amber Header with WafiRan Logo */}
        <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 px-5 py-4 text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="WafiRan"
              className="h-11 w-11 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/50 shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-emerald-950">
                  {activePopup.badge || "বিশেষ অফার"}
                </span>
                {activePopup.isEvergreen && (
                  <span className="rounded-full border border-amber-400/40 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    সারা বছর
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-amber-300 leading-snug">
                {activePopup.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="অফার বন্ধ করুন"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-black text-white hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-center">
          {activePopup.discountPercent ? (
            <div className="mx-auto inline-flex items-center gap-1.5 rounded-2xl border border-amber-400/50 bg-amber-50 px-4 py-2 text-emerald-950">
              <span className="text-2xl font-black">
                {activePopup.discountPercent}%
              </span>
              <span className="text-xs font-extrabold">পর্যন্ত ছাড়</span>
            </div>
          ) : null}

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {activePopup.subtitle ||
              "WafiRan-এর বিশেষ কালেকশন থেকে পছন্দের পণ্য এখনই ক্যাশ অন ডেলিভারিতে অর্ডার করুন।"}
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
            {activePopup.categorySlug && (
              <button
                type="button"
                onClick={handleAction}
                className="w-full sm:flex-1 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 py-3 text-xs sm:text-sm font-black text-emerald-950 shadow-sm hover:brightness-105 transition cursor-pointer"
              >
                {activePopup.ctaLabel || "অফার দেখুন →"}
              </button>
            )}

            <button
              type="button"
              onClick={handleClose}
              className="w-full sm:w-auto rounded-xl border border-emerald-950/20 bg-emerald-50 px-4 py-3 text-xs font-extrabold text-emerald-950 hover:bg-emerald-100 transition cursor-pointer"
            >
              পরে দেখব
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}