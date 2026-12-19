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

const WELCOME_POPUP_DISMISSED_KEY = "wafiran_welcome_popup_dismissed_v1";

const SPARK_DOTS = [
  { top: "-5px", left: "14%", delay: "0s", size: "h-2 w-2" },
  { top: "22%", right: "-5px", delay: "0.35s", size: "h-1.5 w-1.5" },
  { bottom: "18%", left: "-5px", delay: "0.7s", size: "h-2 w-2" },
  { bottom: "-5px", right: "22%", delay: "1.05s", size: "h-1.5 w-1.5" },
];

export default function BannerOfferSection({
  children,
  onSelectCategory,
}: BannerOfferSectionProps) {
  const [offers, setOffers] = useState<OfferCardItem[]>([]);
  const [nowTick, setNowTick] = useState<Date | null>(null);
  const [mobileWelcomeOpen, setMobileWelcomeOpen] = useState(false);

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

  useEffect(() => {
    try {
      const dismissed = sessionStorage.getItem(WELCOME_POPUP_DISMISSED_KEY);
      if (dismissed === "1") return;
    } catch {
      // ignore
    }

    const isMobile =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023px)").matches;
    if (!isMobile) return;

    const t = setTimeout(() => setMobileWelcomeOpen(true), 600);
    return () => clearTimeout(t);
  }, []);

  function dismissMobileWelcome() {
    setMobileWelcomeOpen(false);
    try {
      sessionStorage.setItem(WELCOME_POPUP_DISMISSED_KEY, "1");
    } catch {
      // ignore
    }
  }

  const activeOffer = useMemo(() => {
    if (!offers.length) return null;
    const pool = nowTick
      ? [
          ...getActiveOffersForPosition(offers, "LEFT", nowTick),
          ...getActiveOffersForPosition(offers, "BOTH", nowTick),
          ...getActiveOffersForPosition(offers, "RIGHT", nowTick),
        ]
      : offers.filter((o) => (o as any)?.isActive !== false);
    return pool[0] || offers[0] || null;
  }, [offers, nowTick]);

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

  function renderFireworks(variant: "OFFER" | "WELCOME") {
    return (
      <>
        <style jsx>{`
          @keyframes wafiranFirework {
            0%,
            100% {
              transform: scale(0.45) rotate(0deg);
              opacity: 0.2;
            }
            50% {
              transform: scale(1.55) rotate(45deg);
              opacity: 1;
            }
          }
          @keyframes wafiranWave {
            0%,
            100% {
              transform: translateY(0px) rotate(-3deg);
            }
            50% {
              transform: translateY(-4px) rotate(4deg);
            }
          }
          .wafiran-firework {
            animation: wafiranFirework 1.6s ease-in-out infinite;
          }
          .wafiran-wave {
            animation: wafiranWave 2s ease-in-out infinite;
          }
        `}</style>

        <div
          className={`pointer-events-none absolute -inset-0.5 rounded-2xl blur-sm opacity-90 transition ${
            variant === "OFFER"
              ? "bg-gradient-to-r from-amber-400/40 via-red-400/25 to-emerald-400/35"
              : "bg-gradient-to-r from-white/35 via-amber-300/45 to-emerald-300/35"
          }`}
        />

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
            className={`wafiran-firework pointer-events-none absolute z-20 ${dot.size} rounded-full ${
              variant === "OFFER"
                ? "bg-amber-300 shadow-[0_0_9px_2px_rgba(251,191,36,0.95)]"
                : "bg-white shadow-[0_0_9px_2px_rgba(255,255,255,0.95)]"
            }`}
          />
        ))}
      </>
    );
  }

  function renderOfferCard(offer: OfferCardItem | null) {
    if (!offer) return null;

    const pct = getOfferDiscountPercent(offer);
    const badgeText = pct > 0 ? `${pct}% ছাড়` : offer.badge || "অফার";
    const countdown = nowTick ? getOfferCountdown(offer, nowTick) : null;
    const offerNote =
      offer.subtitle?.trim() ||
      "Man Fashion-এ বিশেষ ছাড় চলছে, এখনই অর্ডার করুন!";

    return (
      <div className="relative group h-full">
        {renderFireworks("OFFER")}

        <aside className="relative z-10 flex h-full min-h-[210px] lg:min-h-[300px] flex-col justify-between rounded-2xl border border-amber-300/85 bg-gradient-to-b from-emerald-950 via-[#072b22] to-emerald-950 p-2.5 text-white shadow-[0_12px_28px_-10px_rgba(2,44,34,0.85)]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                {badgeText}
              </span>
              {countdown && !countdown.expired && countdown.shortLabel && (
                <span className="rounded border border-amber-300/50 bg-emerald-900/90 px-1 py-0.5 text-[8px] font-extrabold text-amber-300">
                  {countdown.shortLabel}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-[8px] font-black uppercase tracking-wider text-amber-300">
                ⚡ Live Offer
              </p>
              <h3 className="text-xs font-black leading-snug text-white line-clamp-2">
                {offer.title}
              </h3>
              <p className="text-[10px] leading-snug text-white/90 line-clamp-4">
                {offerNote}
              </p>
            </div>
          </div>

          <div className="pt-2 space-y-1">
            <button
              type="button"
              onClick={() => handleOpenCategory(offer.categorySlug)}
              className="w-full rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 py-1.5 text-[10px] font-black text-emerald-950 shadow hover:brightness-105 transition cursor-pointer"
            >
              অর্ডার করুন →
            </button>
            <Link
              href="/orders"
              className="block text-center text-[9px] font-bold text-amber-200/90 hover:text-amber-300"
            >
              ট্র্যাক অর্ডার
            </Link>
          </div>
        </aside>
      </div>
    );
  }

  function renderWelcomeCard(isPopup = false) {
    return (
      <div className="relative group h-full">
        {renderFireworks("WELCOME")}

        <aside
          className={`relative z-10 flex h-full ${
            isPopup ? "min-h-[260px] p-4" : "min-h-[210px] lg:min-h-[300px] p-2.5"
          } flex-col justify-between rounded-2xl border border-white/60 bg-gradient-to-b from-[#063628] via-emerald-900 to-emerald-950 text-white shadow-[0_14px_32px_-10px_rgba(2,44,34,0.9)]`}
        >
          <div className="space-y-2 text-center">
            <div className="flex items-center justify-between gap-1">
              <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-emerald-950">
                🎆 Welcome
              </span>
              {isPopup && (
                <button
                  type="button"
                  onClick={dismissMobileWelcome}
                  aria-label="পপআপ বন্ধ করুন"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/40 bg-emerald-950/80 text-xs font-black text-white hover:bg-red-600 transition cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Cartoon Shopkeeper Animation */}
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-300 bg-white/95 shadow-md wafiran-wave">
              <svg
                viewBox="0 0 64 64"
                className="h-11 w-11"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="32" cy="24" r="12" fill="#FDE68A" stroke="#064E3B" strokeWidth="2.5" />
                <path d="M21 21C23 13 41 13 43 21" fill="#065F46" />
                <circle cx="28" cy="24" r="1.8" fill="#064E3B" />
                <circle cx="36" cy="24" r="1.8" fill="#064E3B" />
                <path d="M27 29C29 32 35 32 37 29" stroke="#064E3B" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M18 52C20 42 44 42 46 52" fill="#10B981" stroke="#064E3B" strokeWidth="2.5" />
                <path d="M46 43L55 34" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
            </div>

            <div className="space-y-1">
              <h3 className="text-xs sm:text-sm font-black leading-snug text-white">
                Welcome to our Shop Market!
              </h3>
              <p className="text-[10px] sm:text-[11px] leading-snug text-white/90">
                মার্কেটে শপিং করুন নিশ্চিন্তে — ক্যাশ অন ডেলিভারি ও দ্রুত সাপোর্ট।
              </p>
            </div>
          </div>

          <div className="pt-2 space-y-1">
            <button
              type="button"
              onClick={() => {
                if (isPopup) dismissMobileWelcome();
                handleOpenCategory();
              }}
              className="w-full rounded-lg border border-white/60 bg-white px-2 py-1.5 text-[10px] font-black text-emerald-950 shadow hover:bg-amber-300 transition cursor-pointer"
            >
              শপিং শুরু করুন →
            </button>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <>
      <div className="mt-0.5 flex flex-col lg:flex-row items-stretch gap-2.5">
        {/* Desktop Left Stack: 1 Offer Card + 1 Welcome Card */}
        <div className="hidden lg:grid lg:grid-cols-2 lg:w-[300px] lg:shrink-0 gap-2">
          {renderOfferCard(activeOffer)}
          {renderWelcomeCard(false)}
        </div>

        {/* Banner */}
        <div className="min-w-0 flex-1">{children}</div>

        {/* Mobile: ONLY 1 Offer Card below banner */}
        {activeOffer && (
          <div className="lg:hidden w-full">{renderOfferCard(activeOffer)}</div>
        )}
      </div>

      {/* Mobile Popup Modal for Welcome Card (closes on X click) */}
      {mobileWelcomeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-[2px] lg:hidden">
          <div className="w-full max-w-[310px]">{renderWelcomeCard(true)}</div>
        </div>
      )}
    </>
  );
}