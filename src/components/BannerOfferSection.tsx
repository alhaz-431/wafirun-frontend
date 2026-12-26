"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getActiveOffersForPosition,
  getOfferCountdown,
  getOfferDiscountPercent,
  OfferCardItem,
  OfferPosition,
  readOffersFromStorage,
  writeOffersToStorage,
} from "@/lib/offers";

interface BannerOfferSectionProps {
  children: React.ReactNode;
  onSelectCategory?: (slug: string) => void;
}

type EnrichedOfferItem = OfferCardItem & {
  categoryName?: string;
};

const WELCOME_POPUP_DISMISSED_KEY = "wafiran_welcome_popup_dismissed_v1";
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

function formatCategoryLabel(raw?: string): string {
  const cleaned = String(raw || "").trim();
  if (!cleaned) return "";
  return cleaned
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function mapApiOffer(row: any): EnrichedOfferItem {
  const discount =
    typeof row?.discountPercent === "number" && row.discountPercent > 0
      ? row.discountPercent
      : undefined;

  const rawSlug =
    row?.categorySlug ||
    row?.category?.slug ||
    (typeof row?.category === "string" ? row.category : "") ||
    undefined;

  const rawCategoryName =
    row?.categoryName ||
    row?.category?.name ||
    row?.categoryTitle ||
    (typeof row?.category === "string" ? row.category : "") ||
    undefined;

  return {
    id: String(row?.id || `offer-${Date.now()}`),
    title: String(row?.title || ""),
    subtitle: row?.subtitle || undefined,
    badge: row?.badge || (discount ? `${discount}% ছাড়` : "অফার"),
    discountPercent: discount,
    categorySlug: rawSlug,
    categoryName: rawCategoryName,
    position: (row?.position as OfferPosition) || "BOTH",
    ctaLabel: "কালেকশন দেখুন →",
    isEvergreen: Boolean(row?.isYearRound),
    durationHours:
      typeof row?.durationHours === "number" ? row.durationHours : undefined,
    startsAt: row?.startAt || undefined,
    endsAt: row?.endAt || undefined,
    isActive: row?.isActive !== false,
  };
}

const SPARK_DOTS = [
  { top: "-5px", left: "14%", delay: "0s", size: "h-2 w-2" },
  { top: "22%", right: "-5px", delay: "0.35s", size: "h-1.5 w-1.5" },
  { bottom: "18%", left: "-5px", delay: "0.7s", size: "h-2 w-2" },
  { bottom: "-5px", right: "22%", delay: "1.05s", size: "h-1.5 w-1.5" },
];

const BALLOONS = [
  { left: "6%", size: 11, color: "#ef4444", delay: "0s", dur: "3.4s" },
  { left: "18%", size: 9, color: "#facc15", delay: "0.7s", dur: "3.9s" },
  { left: "32%", size: 12, color: "#ffffff", delay: "1.3s", dur: "3.2s" },
  { left: "48%", size: 10, color: "#fb923c", delay: "0.4s", dur: "4.1s" },
  { left: "63%", size: 12, color: "#34d399", delay: "1.8s", dur: "3.6s" },
  { left: "77%", size: 9, color: "#f472b6", delay: "1.0s", dur: "3.5s" },
  { left: "89%", size: 11, color: "#fde047", delay: "2.2s", dur: "3.8s" },
  { left: "25%", size: 8, color: "#60a5fa", delay: "2.6s", dur: "3.3s" },
  { left: "56%", size: 11, color: "#f87171", delay: "1.5s", dur: "4.0s" },
  { left: "83%", size: 10, color: "#ffffff", delay: "0.2s", dur: "3.7s" },
];

export default function BannerOfferSection({
  children,
  onSelectCategory,
}: BannerOfferSectionProps) {
  const [offers, setOffers] = useState<EnrichedOfferItem[]>([]);
  const [nowTick, setNowTick] = useState<Date | null>(null);
  const [mobileWelcomeOpen, setMobileWelcomeOpen] = useState(false);

  useEffect(() => {
    const syncFromStorage = () => {
      const stored = readOffersFromStorage() as EnrichedOfferItem[];
      setOffers(stored.map(mapApiOffer));
      setNowTick(new Date());
    };

    const fetchFromApi = async () => {
      try {
        const res = await fetch(`${API_BASE}/offers`, { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        const rows = Array.isArray(json?.data) ? json.data : [];
        const activeRows = rows
          .filter((r: any) => r?.isActive !== false)
          .map(mapApiOffer);
        setOffers(activeRows);
        writeOffersToStorage(activeRows);
        setNowTick(new Date());
      } catch {
        // API ফেল করলে storage fallback থাকবে
      }
    };

    syncFromStorage();
    fetchFromApi();

    const timer = setInterval(() => setNowTick(new Date()), 1000);
    window.addEventListener("storage", syncFromStorage);
    window.addEventListener("wafiran-offers-updated", fetchFromApi);

    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", syncFromStorage);
      window.removeEventListener("wafiran-offers-updated", fetchFromApi);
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
      : offers.filter((o) => o?.isActive !== false);
    return (pool[0] as EnrichedOfferItem) || offers[0] || null;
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
          @keyframes wafiranBalloonRisePop {
            0% {
              transform: translateY(24px) translateX(0px) scale(0.5);
              opacity: 0;
            }
            15% {
              opacity: 0.95;
            }
            70% {
              transform: translateY(-58px) translateX(6px) scale(1.08);
              opacity: 0.95;
            }
            85% {
              transform: translateY(-72px) translateX(-3px) scale(1.45);
              opacity: 1;
            }
            100% {
              transform: translateY(-82px) translateX(0px) scale(2);
              opacity: 0;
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
          .wafiran-balloon {
            animation-name: wafiranBalloonRisePop;
            animation-timing-function: ease-out;
            animation-iteration-count: infinite;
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

        <div className="pointer-events-none absolute inset-0 z-20 overflow-visible">
          {BALLOONS.map((b, i) => (
            <div
              key={i}
              style={{
                left: b.left,
                bottom: "-4px",
                animationDelay: b.delay,
                animationDuration: b.dur,
              }}
              className="wafiran-balloon absolute flex flex-col items-center"
            >
              <span
                style={{
                  width: `${b.size}px`,
                  height: `${Math.round(b.size * 1.18)}px`,
                  backgroundColor: b.color,
                  boxShadow: `0 0 8px ${b.color}`,
                }}
                className="block rounded-full border border-white/60"
              />
              <span
                style={{ backgroundColor: b.color }}
                className="h-2 w-[1.5px] opacity-80"
              />
            </div>
          ))}
        </div>
      </>
    );
  }

  function renderOfferCard(offer: EnrichedOfferItem | null) {
    if (!offer) return null;

    const pct = getOfferDiscountPercent(offer);
    const badgeText = pct > 0 ? `${pct}% ছাড়` : offer.badge || "অফার";
    const countdown = nowTick ? getOfferCountdown(offer, nowTick) : null;

    const categoryLabel = formatCategoryLabel(
      offer.categoryName || offer.categorySlug
    );
    const offerTitle =
      String(offer.title || "").trim() ||
      (categoryLabel ? `${categoryLabel} স্পেশাল অফার` : "বিশেষ অফার");

    const offerNote =
      String(offer.subtitle || "").trim() ||
      (categoryLabel
        ? `${categoryLabel} ক্যাটাগরির পণ্যে বিশেষ ছাড় চলছে — স্টক সীমিত, এখনই অর্ডার করুন!`
        : "নির্বাচিত পণ্যে বিশেষ ছাড় চলছে — স্টক সীমিত, এখনই অর্ডার করুন!");

    return (
      <div className="relative group flex-1 flex flex-col">
        {renderFireworks("OFFER")}

        <aside className="relative z-10 flex-1 flex flex-col justify-between rounded-xl border border-amber-300/85 bg-gradient-to-br from-emerald-950 via-[#072b22] to-emerald-950 p-3 text-white shadow-[0_12px_28px_-10px_rgba(2,44,34,0.85)] space-y-2.5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-1 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                  {badgeText}
                </span>
                {categoryLabel && (
                  <span className="rounded border border-amber-300/40 bg-white/10 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-200">
                    {categoryLabel}
                  </span>
                )}
              </div>
              {countdown && !countdown.expired && countdown.shortLabel && (
                <span className="rounded border border-amber-300/50 bg-emerald-900/90 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-300">
                  ⏱ {countdown.shortLabel}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                ⚡ Live Offer
              </p>
              <h3 className="text-sm font-black leading-snug text-white">
                {offerTitle}
              </h3>
              <p className="text-[11px] leading-relaxed text-white/90">
                {offerNote}
              </p>
            </div>

            <div className="rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-2 text-[10px] space-y-1 text-white/90">
              <p className="font-bold text-amber-200">✓ Cash on Delivery</p>
              <p>ময়মনসিংহ ৳৬০ • বাইরে ৳১২০</p>
              <p className="text-white/80">✓ সহজ এক্সচেঞ্জ সুবিধা</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => handleOpenCategory(offer.categorySlug)}
              className="flex-1 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 py-1.5 text-[11px] font-black text-emerald-950 shadow hover:brightness-105 transition cursor-pointer"
            >
              অর্ডার করুন →
            </button>
            <Link
              href="/orders"
              className="rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-white hover:text-amber-200"
            >
              ট্র্যাক
            </Link>
          </div>
        </aside>
      </div>
    );
  }

  function renderWelcomeCard(isPopup = false) {
    return (
      <div className="relative group flex-1 flex flex-col">
        {renderFireworks("WELCOME")}

        <aside
          className={`relative z-10 flex-1 flex flex-col justify-between rounded-xl border border-white/60 bg-gradient-to-br from-[#063628] via-emerald-900 to-emerald-950 text-white shadow-[0_14px_32px_-10px_rgba(2,44,34,0.9)] ${
            isPopup ? "p-4 space-y-3" : "p-3 space-y-2.5"
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-amber-300 bg-white/95 shadow wafiran-wave">
                  <svg
                    viewBox="0 0 64 64"
                    className="h-9 w-9"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="32"
                      cy="24"
                      r="12"
                      fill="#FDE68A"
                      stroke="#064E3B"
                      strokeWidth="2.5"
                    />
                    <path d="M21 21C23 13 41 13 43 21" fill="#065F46" />
                    <circle cx="28" cy="24" r="1.8" fill="#064E3B" />
                    <circle cx="36" cy="24" r="1.8" fill="#064E3B" />
                    <path
                      d="M27 29C29 32 35 32 37 29"
                      stroke="#064E3B"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M18 52C20 42 44 42 46 52"
                      fill="#10B981"
                      stroke="#064E3B"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M46 43L55 34"
                      stroke="#F59E0B"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <span className="inline-block rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-emerald-950">
                    🎈 Welcome
                  </span>
                  <h3 className="text-xs sm:text-sm font-black leading-tight text-white">
                    Welcome to our Shop Market!
                  </h3>
                </div>
              </div>

              {isPopup && (
                <button
                  type="button"
                  onClick={dismissMobileWelcome}
                  aria-label="পপআপ বন্ধ করুন"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/40 bg-emerald-950/80 text-xs font-black text-white hover:bg-red-600 transition cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <p className="text-[11px] leading-relaxed text-white/90">
              মার্কেটে শপিং করুন নিশ্চিন্তে — যাচাইকৃত প্রোডাক্ট, লগইন ছাড়াই চেকআউট ও দ্রুত সাপোর্ট।
            </p>

            <div className="rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-2 text-[10px] space-y-1 text-white/90">
              <p className="font-bold text-amber-200">✓ 100% Verified Quality</p>
              <p>✓ Order Code দিয়ে লাইভ ট্র্যাকিং</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isPopup) dismissMobileWelcome();
              handleOpenCategory();
            }}
            className="w-full rounded-lg border border-white/60 bg-white px-2.5 py-1.5 text-[11px] font-black text-emerald-950 shadow hover:bg-amber-300 transition cursor-pointer"
          >
            শপিং শুরু করুন →
          </button>
        </aside>
      </div>
    );
  }

  return (
    <>
      <div className="mt-0.5 flex flex-col lg:flex-row items-stretch gap-2.5">
        <div className="hidden lg:flex lg:w-[245px] lg:shrink-0 flex-col gap-2.5">
          {renderOfferCard(activeOffer)}
          {renderWelcomeCard(false)}
        </div>

        <div className="min-w-0 flex-1 w-full">{children}</div>

        {activeOffer && (
          <div className="lg:hidden w-full">{renderOfferCard(activeOffer)}</div>
        )}
      </div>

      {mobileWelcomeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-[2px] lg:hidden">
          <div className="w-full max-w-[310px]">{renderWelcomeCard(true)}</div>
        </div>
      )}
    </>
  );
}