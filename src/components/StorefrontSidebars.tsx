"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getActiveOffersForSide,
  OfferCardItem,
  readOffersFromStorage,
} from "@/lib/offers";

const FINGER_RULES = [
  { num: "১", title: "পণ্য বাছুন", hint: "ক্যাটাগরি থেকে পছন্দ করুন" },
  { num: "২", title: "সাইজ নিন", hint: "S, M, L, XL বা XXL" },
  { num: "৩", title: "কার্টে দিন", hint: "Add to Cart চাপুন" },
  { num: "৪", title: "ঠিকানা দিন", hint: "নাম, ফোন ও ঠিকানা" },
  { num: "৫", title: "অর্ডার করুন", hint: "ক্যাশ অন ডেলিভারি" },
];

function useSideOffers(side: "LEFT" | "RIGHT"): OfferCardItem[] {
  const [allOffers, setAllOffers] = useState<OfferCardItem[]>([]);

  useEffect(() => {
    const sync = () => setAllOffers(readOffersFromStorage());
    sync();

    window.addEventListener("storage", sync);
    window.addEventListener("wafiran-offers-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("wafiran-offers-updated", sync);
    };
  }, []);

  return useMemo(
    () => getActiveOffersForSide(allOffers, side),
    [allOffers, side]
  );
}

function WhiteOfferCard({
  offer,
  onSelectCategory,
  delayMs = 0,
}: {
  offer: OfferCardItem;
  onSelectCategory?: (category: string) => void;
  delayMs?: number;
}) {
  const discountLabel =
    offer.badge ||
    (offer.discountPercent ? `${offer.discountPercent}% ছাড়` : "বিশেষ অফার");

  return (
    <div
      style={{ animationDelay: `${delayMs}ms` }}
      className="wafiran-rise-float rounded-2xl border-2 border-red-500/35 bg-white p-4 text-emerald-950 shadow-xl ring-1 ring-amber-400/40 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="wafiran-red-wiggle inline-flex items-center rounded-full bg-red-600 px-3 py-1 text-xs font-black text-white shadow-sm">
          {discountLabel}
        </span>
        {offer.isEvergreen && (
          <span className="rounded-full bg-emerald-50 border border-emerald-700/25 px-2 py-0.5 text-[10px] font-extrabold text-emerald-900">
            সারা বছর
          </span>
        )}
      </div>

      <p className="text-base sm:text-lg font-black text-emerald-950 leading-snug tracking-tight">
        ✦ {offer.title}
      </p>

      {offer.subtitle && (
        <p className="text-xs text-slate-600 leading-relaxed">
          {offer.subtitle}
        </p>
      )}

      {offer.categorySlug && onSelectCategory ? (
        <button
          type="button"
          onClick={() => onSelectCategory(offer.categorySlug!)}
          className="w-full rounded-xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 py-2.5 text-xs font-black text-amber-300 border border-amber-400/50 hover:brightness-110 transition cursor-pointer"
        >
          {offer.ctaLabel || "কালেকশন দেখুন →"}
        </button>
      ) : (
        <Link
          href="/checkout"
          className="block w-full rounded-xl bg-amber-400 py-2 text-center text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
        >
          অর্ডার করুন →
        </Link>
      )}
    </div>
  );
}

function OfferMotionStyles() {
  return (
    <style jsx global>{`
      @keyframes wafiranRiseIn {
        0% {
          opacity: 0;
          transform: translateY(34px) scale(0.96);
        }
        100% {
          opacity: 1;
          transform: translateY(0px) scale(1);
        }
      }

      @keyframes wafiranBob {
        0%,
        100% {
          transform: translateY(0px);
        }
        50% {
          transform: translateY(-7px);
        }
      }

      @keyframes wafiranRedShake {
        0%,
        100% {
          transform: scale(1) rotate(0deg);
        }
        25% {
          transform: scale(1.08) rotate(-3deg);
        }
        50% {
          transform: scale(1.1) rotate(3deg);
        }
        75% {
          transform: scale(1.06) rotate(-2deg);
        }
      }

      .wafiran-rise-float {
        animation:
          wafiranRiseIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) both,
          wafiranBob 3.2s ease-in-out 0.7s infinite;
      }

      .wafiran-red-wiggle {
        animation: wafiranRedShake 1.9s ease-in-out infinite;
      }
    `}</style>
  );
}

export function BannerLeftOffers({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  const offers = useSideOffers("LEFT");
  if (offers.length === 0) return null;

  return (
    <div className="hidden xl:flex w-64 shrink-0 flex-col justify-center gap-3">
      <OfferMotionStyles />
      {offers.slice(0, 2).map((offer, i) => (
        <WhiteOfferCard
          key={offer.id}
          offer={offer}
          onSelectCategory={onSelectCategory}
          delayMs={i * 120}
        />
      ))}
    </div>
  );
}

export function BannerRightOffers({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  const offers = useSideOffers("RIGHT");
  if (offers.length === 0) return null;

  return (
    <div className="hidden xl:flex w-64 shrink-0 flex-col justify-center gap-3">
      <OfferMotionStyles />
      {offers.slice(0, 2).map((offer, i) => (
        <WhiteOfferCard
          key={offer.id}
          offer={offer}
          onSelectCategory={onSelectCategory}
          delayMs={180 + i * 120}
        />
      ))}
    </div>
  );
}

export function MobileOffersStrip({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  const leftOffers = useSideOffers("LEFT");
  const rightOffers = useSideOffers("RIGHT");

  const combined = useMemo(() => {
    const map = new Map<string, OfferCardItem>();
    [...leftOffers, ...rightOffers].forEach((item) => map.set(item.id, item));
    return Array.from(map.values());
  }, [leftOffers, rightOffers]);

  if (combined.length === 0) return null;

  return (
    <div className="flex xl:hidden gap-3 overflow-x-auto pb-1">
      <OfferMotionStyles />
      {combined.map((offer, i) => (
        <div key={offer.id} className="min-w-[270px] max-w-[300px] shrink-0">
          <WhiteOfferCard
            offer={offer}
            onSelectCategory={onSelectCategory}
            delayMs={i * 100}
          />
        </div>
      ))}
    </div>
  );
}

export function LeftOrderGuideSidebar() {
  return (
    <aside className="hidden 2xl:block w-44 shrink-0 self-stretch">
      <style jsx>{`
        @keyframes gentleFloat {
          0%,
          100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-4px);
          }
        }
        @keyframes handWave {
          0%,
          100% {
            transform: rotate(-2deg) translateY(0px);
          }
          50% {
            transform: rotate(3deg) translateY(-2px);
          }
        }
        .wafiran-float {
          animation: gentleFloat 3.4s ease-in-out infinite;
        }
        .wafiran-hand {
          transform-origin: 40px 92px;
          animation: handWave 2.8s ease-in-out infinite;
        }
      `}</style>

      <div className="sticky top-20 z-20 rounded-2xl border border-amber-400/55 bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 p-2.5 text-white shadow-xl">
        <div className="text-center border-b border-amber-400/25 pb-1.5">
          <span className="inline-block rounded-full bg-amber-400/20 px-2 py-0.5 text-[9px] font-black tracking-wider text-amber-300 border border-amber-400/35">
            ✦ ৫ আঙুলে নিয়ম
          </span>
          <p className="mt-1 text-[11px] font-black text-white leading-tight">
            সহজে অর্ডার করুন
          </p>
        </div>

        <ol className="mt-2 space-y-1.5">
          {FINGER_RULES.map((item) => (
            <li
              key={item.num}
              className="flex items-start gap-2 rounded-xl bg-white/10 px-2 py-1.5 border border-amber-400/25"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[9.5px] font-black text-emerald-950">
                {item.num}
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-[11px] font-extrabold text-amber-300">
                  {item.title}
                </p>
                <p className="text-[9.5px] text-emerald-100/90">{item.hint}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}

export function RightOffersSidebar({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  return (
    <aside className="hidden 2xl:block w-40 shrink-0 self-stretch">
      <div className="sticky top-20 z-20 space-y-2.5">
        <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 p-2.5 text-white shadow-lg">
          <span className="inline-block rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-black text-emerald-950">
            ডেলিভারি অফার
          </span>
          <p className="mt-1.5 text-[11px] font-black text-amber-300">
            ক্যাশ অন ডেলিভারি
          </p>
          <p className="mt-1 text-[10px] text-emerald-100/90">
            ময়মনসিংহ ৳৬০, বাইরে ৳১২০।
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-950/20 bg-white p-2.5 shadow-md">
          <span className="inline-block rounded-full bg-emerald-950 px-2 py-0.5 text-[9px] font-black text-amber-300">
            কম্বো অফার
          </span>
          <p className="mt-1.5 text-[11px] font-black text-emerald-950">
            কম্বো ও উইন্টার
          </p>
          {onSelectCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory("Combo Pack")}
              className="mt-2 w-full rounded-lg bg-emerald-950 py-1 text-[10px] font-extrabold text-amber-300 hover:bg-emerald-900 transition cursor-pointer"
            >
              Combo Pack
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-400 to-amber-300 p-2.5 text-emerald-950 shadow-md">
          <p className="text-[11px] font-black">সহজ চেকআউট</p>
          <Link
            href="/checkout"
            className="mt-2 block w-full rounded-lg bg-emerald-950 py-1 text-center text-[10px] font-black text-amber-300"
          >
            চেকআউট →
          </Link>
        </div>
      </div>
    </aside>
  );
}