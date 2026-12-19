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

  const hasPercent =
    typeof activePopup.discountPercent === "number" &&
    activePopup.discountPercent > 0;
  const highlightText = hasPercent
    ? `${activePopup.discountPercent}%`
    : activePopup.badge || "";

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-5 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={activePopup.title}
    >
      <style jsx>{`
        @keyframes wafiranGiftFloat {
          0%,
          100% {
            transform: translateY(0px) rotate(-2deg);
          }
          50% {
            transform: translateY(-9px) rotate(3deg);
          }
        }
        @keyframes wafiranMiniFloat {
          0%,
          100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-5px) scale(1.06);
          }
        }
        .wafiran-gift-main {
          animation: wafiranGiftFloat 3.4s ease-in-out infinite;
        }
        .wafiran-gift-mini {
          animation: wafiranMiniFloat 2.6s ease-in-out infinite;
        }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-amber-400/70 bg-gradient-to-br from-[#07596b] via-emerald-950 to-[#032b2a] text-white shadow-2xl"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="অফার বন্ধ করুন"
          className="absolute top-3.5 right-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-amber-300/50 bg-black/35 text-sm font-black text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer"
        >
          ✕
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 p-5 sm:p-7">
          {/* Left: Dynamic Admin Offer + CTA */}
          <div className="sm:col-span-7 space-y-2.5 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2.5">
              <img
                src="/logo.png"
                alt="WafiRan"
                className="h-9 w-9 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/50 shrink-0"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <span className="text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-amber-200">
                {activePopup.title}
              </span>
              {activePopup.isEvergreen && (
                <span className="rounded-full border border-amber-300/40 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                  সারা বছর
                </span>
              )}
            </div>

            {highlightText && (
              <div className="flex items-baseline justify-center sm:justify-start gap-1.5">
                <span className="text-5xl sm:text-6xl font-black tracking-tight text-amber-300 drop-shadow-[0_6px_18px_rgba(251,191,36,0.35)]">
                  {highlightText}
                </span>
                {hasPercent && (
                  <span className="text-lg sm:text-xl font-extrabold text-amber-200">
                    ছাড়
                  </span>
                )}
              </div>
            )}

            {activePopup.badge && hasPercent && (
              <p className="text-sm font-extrabold tracking-wide text-white">
                {activePopup.badge}
              </p>
            )}

            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              {activePopup.subtitle ||
                "WafiRan-এর বিশেষ কালেকশন থেকে পছন্দের পণ্য এখনই ক্যাশ অন ডেলিভারিতে অর্ডার করুন।"}
            </p>

            <div className="pt-1.5 flex flex-col sm:flex-row items-center gap-2.5">
              <button
                type="button"
                onClick={activePopup.categorySlug ? handleAction : handleClose}
                className="w-full sm:w-auto rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 px-5 py-2.5 text-xs sm:text-sm font-black uppercase tracking-wider text-emerald-950 shadow-lg hover:brightness-105 transition cursor-pointer"
              >
                {activePopup.ctaLabel || "অফার দেখুন →"}
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="w-full sm:w-auto rounded-xl border border-amber-300/35 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-amber-100 hover:bg-white/20 transition cursor-pointer"
              >
                পরে দেখব
              </button>
            </div>
          </div>

          {/* Right: Floating Golden Gift Boxes */}
          <div className="sm:col-span-5 relative flex items-center justify-center py-2">
            <div className="wafiran-gift-mini absolute top-1 left-4 h-7 w-7 rounded-md border border-amber-300/70 bg-emerald-900/90 shadow-md" />
            <div className="wafiran-gift-mini absolute bottom-2 right-4 h-6 w-6 rounded-md border border-amber-300/70 bg-teal-900/90 shadow-md" />

            <div className="wafiran-gift-main relative flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center rounded-full bg-amber-400/15 ring-1 ring-amber-300/40">
              <svg viewBox="0 0 160 160" className="h-32 w-32 sm:h-40 sm:w-40">
                <ellipse
                  cx="80"
                  cy="135"
                  rx="48"
                  ry="10"
                  fill="#fbbf24"
                  opacity="0.28"
                />
                <rect
                  x="36"
                  y="66"
                  width="88"
                  height="62"
                  rx="10"
                  fill="#0f766e"
                  stroke="#fbbf24"
                  strokeWidth="3"
                />
                <rect
                  x="30"
                  y="52"
                  width="100"
                  height="20"
                  rx="6"
                  fill="#115e59"
                  stroke="#fbbf24"
                  strokeWidth="3"
                />
                <rect x="73" y="52" width="14" height="76" fill="#fbbf24" />
                <path
                  d="M80 52 C62 28, 42 36, 56 52 Z"
                  fill="#f59e0b"
                  stroke="#fde68a"
                  strokeWidth="2"
                />
                <path
                  d="M80 52 C98 28, 118 36, 104 52 Z"
                  fill="#fbbf24"
                  stroke="#fde68a"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}