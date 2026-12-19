"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getActiveOffersForSide,
  OfferCardItem,
  readOffersFromStorage,
} from "@/lib/offers";

const FINGER_RULES = [
  {
    num: "১",
    title: "পণ্য বাছুন",
    hint: "ক্যাটাগরি থেকে পছন্দ করুন",
  },
  {
    num: "২",
    title: "সাইজ নিন",
    hint: "S, M, L, XL বা XXL",
  },
  {
    num: "৩",
    title: "কার্টে দিন",
    hint: "Add to Cart চাপুন",
  },
  {
    num: "৪",
    title: "ঠিকানা দিন",
    hint: "নাম, ফোন ও ঠিকানা",
  },
  {
    num: "৫",
    title: "অর্ডার করুন",
    hint: "ক্যাশ অন ডেলিভারি",
  },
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

export function LeftOrderGuideSidebar({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  const customOffers = useSideOffers("LEFT");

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

        @keyframes badgePulse {
          0%,
          100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.08);
          }
        }

        @keyframes eyeBlink {
          0%,
          92%,
          100% {
            transform: scaleY(1);
          }
          96% {
            transform: scaleY(0.15);
          }
        }

        .wafiran-float {
          animation: gentleFloat 3.4s ease-in-out infinite;
        }

        .wafiran-hand {
          transform-origin: 40px 92px;
          animation: handWave 2.8s ease-in-out infinite;
        }

        .wafiran-badge {
          transform-box: fill-box;
          transform-origin: center;
          animation: badgePulse 2.4s ease-in-out infinite;
        }

        .wafiran-eye {
          transform-box: fill-box;
          transform-origin: center;
          animation: eyeBlink 4.2s ease-in-out infinite;
        }
      `}</style>

      <div className="sticky top-20 z-20 space-y-2.5">
        {customOffers.length > 0 && (
          <div className="space-y-2">
            {customOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl border border-amber-400/60 bg-gradient-to-b from-emerald-950 to-emerald-900 p-2.5 text-white shadow-lg space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-black text-emerald-950">
                    {offer.badge || "অফার"}
                  </span>
                  {offer.isEvergreen && (
                    <span className="text-[9px] font-bold text-amber-200">
                      সারা বছর
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-black text-amber-300 leading-snug">
                  {offer.title}
                </p>
                {offer.subtitle && (
                  <p className="text-[10px] text-emerald-100/90 leading-snug">
                    {offer.subtitle}
                  </p>
                )}
                {offer.categorySlug && onSelectCategory && (
                  <button
                    type="button"
                    onClick={() => onSelectCategory(offer.categorySlug!)}
                    className="w-full rounded-lg bg-amber-400 py-1 text-[10px] font-black text-emerald-950 hover:bg-amber-300 transition cursor-pointer"
                  >
                    {offer.ctaLabel || "অফার দেখুন →"}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="rounded-2xl border border-amber-400/55 bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 p-2.5 text-white shadow-xl">
          <div className="text-center border-b border-amber-400/25 pb-1.5">
            <span className="inline-block rounded-full bg-amber-400/20 px-2 py-0.5 text-[9px] font-black tracking-wider text-amber-300 border border-amber-400/35">
              ✦ ৫ আঙুলে নিয়ম
            </span>
            <p className="mt-1 text-[11px] font-black text-white leading-tight">
              সহজে অর্ডার করুন
            </p>
          </div>

          {/* Smiling Girl Cartoon with 5 Fingers & Smooth Animation */}
          <div className="my-2 rounded-xl border border-amber-400/30 bg-emerald-950/75 p-1.5">
            <svg
              viewBox="0 0 176 154"
              className="h-32 w-full overflow-visible"
              role="img"
              aria-label="হাসিমুখ মেয়ে কার্টুনের ৫ আঙুলে অর্ডার করার নিয়ম"
            >
              <circle cx="88" cy="78" r="56" fill="#fbbf24" opacity="0.12" />

              <g className="wafiran-float">
                <circle cx="42" cy="38" r="22" fill="#022c22" />
                <path
                  d="M22 33 Q10 26 14 42 Q17 48 24 44 Z"
                  fill="#064e3b"
                  stroke="#fbbf24"
                  strokeWidth="1.4"
                />
                <path
                  d="M62 33 Q74 26 70 42 Q67 48 60 44 Z"
                  fill="#064e3b"
                  stroke="#fbbf24"
                  strokeWidth="1.4"
                />

                <circle
                  cx="42"
                  cy="40"
                  r="16.5"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2"
                />

                <path
                  d="M26 35 Q34 25 42 34 Q50 25 58 35 Q55 22 42 22 Q29 22 26 35 Z"
                  fill="#022c22"
                />

                <g className="wafiran-eye">
                  <circle cx="36.5" cy="40" r="2" fill="#022c22" />
                  <circle cx="37.2" cy="39.2" r="0.7" fill="#ffffff" />
                  <circle cx="47.5" cy="40" r="2" fill="#022c22" />
                  <circle cx="48.2" cy="39.2" r="0.7" fill="#ffffff" />
                </g>

                <ellipse
                  cx="32.5"
                  cy="44"
                  rx="2.8"
                  ry="1.8"
                  fill="#fb923c"
                  opacity="0.6"
                />
                <ellipse
                  cx="51.5"
                  cy="44"
                  rx="2.8"
                  ry="1.8"
                  fill="#fb923c"
                  opacity="0.6"
                />

                <path
                  d="M35.5 45.5 Q42 52 48.5 45.5"
                  fill="#fffbeb"
                  stroke="#022c22"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                <path
                  d="M26 57 Q42 66 58 57 L62 76 L22 76 Z"
                  fill="#047857"
                  stroke="#fbbf24"
                  strokeWidth="1.6"
                />
              </g>

              <g className="wafiran-hand" transform="translate(82, 22)">
                <path
                  d="M12 76 L-4 58 Q-9 53 -4 48 Q1 44 6 49 L20 64 Z"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <rect
                  x="15"
                  y="14"
                  width="12.5"
                  height="48"
                  rx="6.25"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2"
                />
                <rect
                  x="30.5"
                  y="5"
                  width="13"
                  height="57"
                  rx="6.5"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2"
                />
                <rect
                  x="46"
                  y="13"
                  width="12.5"
                  height="49"
                  rx="6.25"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2"
                />
                <rect
                  x="60.5"
                  y="25"
                  width="11.5"
                  height="39"
                  rx="5.75"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2"
                />

                <path
                  d="M11 60 Q42 54 73 61 L70 93 Q42 101 14 92 Z"
                  fill="#fcd34d"
                  stroke="#064e3b"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />

                <rect
                  x="15"
                  y="91"
                  width="54"
                  height="10"
                  rx="4.5"
                  fill="#047857"
                  stroke="#fbbf24"
                  strokeWidth="1.6"
                />

                <g className="wafiran-badge">
                  <circle
                    cx="-1"
                    cy="54"
                    r="7.5"
                    fill="#fbbf24"
                    stroke="#022c22"
                    strokeWidth="1.4"
                  />
                  <text
                    x="-1"
                    y="56.8"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#022c22"
                  >
                    ১
                  </text>
                </g>

                <g className="wafiran-badge">
                  <circle
                    cx="21.25"
                    cy="21"
                    r="7.5"
                    fill="#fbbf24"
                    stroke="#022c22"
                    strokeWidth="1.4"
                  />
                  <text
                    x="21.25"
                    y="23.8"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#022c22"
                  >
                    ২
                  </text>
                </g>

                <g className="wafiran-badge">
                  <circle
                    cx="37"
                    cy="12"
                    r="7.5"
                    fill="#fbbf24"
                    stroke="#022c22"
                    strokeWidth="1.4"
                  />
                  <text
                    x="37"
                    y="14.8"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#022c22"
                  >
                    ৩
                  </text>
                </g>

                <g className="wafiran-badge">
                  <circle
                    cx="52.25"
                    cy="20"
                    r="7.5"
                    fill="#fbbf24"
                    stroke="#022c22"
                    strokeWidth="1.4"
                  />
                  <text
                    x="52.25"
                    y="22.8"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#022c22"
                  >
                    ৪
                  </text>
                </g>

                <g className="wafiran-badge">
                  <circle
                    cx="66.25"
                    cy="31"
                    r="7.5"
                    fill="#fbbf24"
                    stroke="#022c22"
                    strokeWidth="1.4"
                  />
                  <text
                    x="66.25"
                    y="33.8"
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#022c22"
                  >
                    ৫
                  </text>
                </g>
              </g>
            </svg>
          </div>

          <ol className="space-y-1.5">
            {FINGER_RULES.map((item) => (
              <li
                key={item.num}
                className="flex items-start gap-2 rounded-xl bg-white/10 px-2 py-1.5 border border-amber-400/25 hover:border-amber-400/60 transition-colors duration-200"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[9.5px] font-black text-emerald-950 shadow-2xs">
                  {item.num}
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] font-extrabold text-amber-300">
                    {item.title}
                  </p>
                  <p className="text-[9.5px] font-medium text-emerald-100/90">
                    {item.hint}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </aside>
  );
}

export function RightOffersSidebar({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  const customOffers = useSideOffers("RIGHT");

  return (
    <aside className="hidden 2xl:block w-40 shrink-0 self-stretch">
      <div className="sticky top-20 z-20 space-y-2.5">
        {customOffers.map((offer) => (
          <div
            key={offer.id}
            className="rounded-2xl border border-amber-400/60 bg-white p-2.5 shadow-md transition-transform duration-200 hover:-translate-y-0.5 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="inline-block rounded-full bg-emerald-950 px-2 py-0.5 text-[9px] font-black text-amber-300">
                {offer.badge || "বিশেষ অফার"}
              </span>
              {offer.isEvergreen && (
                <span className="text-[9px] font-bold text-emerald-800">
                  সারা বছর
                </span>
              )}
            </div>
            <p className="text-[11px] font-black text-emerald-950 leading-snug">
              {offer.title}
            </p>
            {offer.subtitle && (
              <p className="text-[10px] leading-snug text-slate-600">
                {offer.subtitle}
              </p>
            )}
            {offer.categorySlug && onSelectCategory && (
              <button
                type="button"
                onClick={() => onSelectCategory(offer.categorySlug!)}
                className="w-full rounded-lg bg-amber-400 py-1 text-[10px] font-black text-emerald-950 hover:bg-amber-300 transition cursor-pointer"
              >
                {offer.ctaLabel || "অফার দেখুন →"}
              </button>
            )}
          </div>
        ))}

        {/* Offer 1 */}
        <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 p-2.5 text-white shadow-lg transition-transform duration-200 hover:-translate-y-0.5">
          <span className="inline-block rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-black text-emerald-950">
            ডেলিভারি অফার
          </span>
          <p className="mt-1.5 text-[11px] font-black text-amber-300 leading-snug">
            ক্যাশ অন ডেলিভারি
          </p>
          <p className="mt-1 text-[10px] leading-snug text-emerald-100/90">
            ময়মনসিংহ ৳৬০, বাইরে ৳১২০।
          </p>
        </div>

        {/* Offer 2 */}
        <div className="rounded-2xl border border-emerald-950/20 bg-white p-2.5 shadow-md transition-transform duration-200 hover:-translate-y-0.5">
          <span className="inline-block rounded-full bg-emerald-950 px-2 py-0.5 text-[9px] font-black text-amber-300">
            কম্বো অফার
          </span>
          <p className="mt-1.5 text-[11px] font-black text-emerald-950 leading-snug">
            কম্বো ও উইন্টার
          </p>
          <p className="mt-1 text-[10px] leading-snug text-slate-600">
            সাশ্রয়ী কালেকশন দেখুন।
          </p>
          {onSelectCategory ? (
            <button
              type="button"
              onClick={() => onSelectCategory("Combo Pack")}
              className="mt-2 w-full rounded-lg bg-emerald-950 py-1 text-[10px] font-extrabold text-amber-300 hover:bg-emerald-900 transition cursor-pointer"
            >
              Combo Pack
            </button>
          ) : null}
        </div>

        {/* Offer 3 */}
        <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-400 to-amber-300 p-2.5 text-emerald-950 shadow-md transition-transform duration-200 hover:-translate-y-0.5">
          <p className="text-[10px] font-black uppercase tracking-wider text-emerald-900">
            দ্রুত অর্ডার
          </p>
          <p className="mt-0.5 text-[11px] font-black leading-snug">
            সহজ চেকআউট
          </p>
          <Link
            href="/checkout"
            className="mt-2 block w-full text-center rounded-lg bg-emerald-950 py-1 text-[10px] font-black text-amber-300 hover:bg-emerald-900 transition"
          >
            চেকআউট →
          </Link>
        </div>
      </div>
    </aside>
  );
}

export function MobileOffersStrip({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  const leftOffers = useSideOffers("LEFT");
  const rightOffers = useSideOffers("RIGHT");
  const combined = useMemo(
    () => [...leftOffers, ...rightOffers],
    [leftOffers, rightOffers]
  );

  if (combined.length === 0) return null;

  return (
    <div className="flex 2xl:hidden gap-2.5 overflow-x-auto pb-1">
      {combined.map((offer) => (
        <div
          key={offer.id}
          className="min-w-[220px] shrink-0 rounded-2xl border border-amber-400/55 bg-gradient-to-r from-emerald-950 to-emerald-900 p-3 text-white shadow-sm space-y-1.5"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-black text-emerald-950">
              {offer.badge || "অফার"}
            </span>
            {offer.isEvergreen && (
              <span className="text-[9px] font-bold text-amber-200">
                সারা বছর
              </span>
            )}
          </div>
          <p className="text-xs font-black text-amber-300 truncate">
            {offer.title}
          </p>
          {offer.categorySlug && onSelectCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory(offer.categorySlug!)}
              className="w-full rounded-lg bg-amber-400 py-1 text-[10px] font-black text-emerald-950 hover:bg-amber-300 transition cursor-pointer"
            >
              {offer.ctaLabel || "অফার দেখুন →"}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}