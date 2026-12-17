"use client";

import React from "react";
import Link from "next/link";

const ORDER_STEPS = [
  {
    finger: "১",
    label: "বৃদ্ধাঙ্গুলি",
    title: "পণ্য ও ক্যাটাগরি বাছুন",
    desc: "ক্যাটাগরি বা সব পণ্য থেকে পছন্দের পোশাক বেছে নিন।",
  },
  {
    finger: "২",
    label: "তর্জনী",
    title: "সাইজ ও পরিমাণ ঠিক করুন",
    desc: "আপনার সঠিক সাইজ (S/M/L/XL/XXL) ও সংখ্যা নির্বাচন করুন।",
  },
  {
    finger: "৩",
    label: "মধ্যমা",
    title: "কার্টে যোগ করুন",
    desc: "‘Add to Cart’ চাপুন বা সরাসরি চেকআউটে যান।",
  },
  {
    finger: "৪",
    label: "অনামিকা",
    title: "নাম, ফোন ও ঠিকানা দিন",
    desc: "ডেলিভারির জন্য সঠিক মোবাইল নম্বর ও ঠিকানা লিখুন।",
  },
  {
    finger: "৫",
    label: "কনিষ্ঠা",
    title: "অর্ডার কনফার্ম করুন",
    desc: "ক্যাশ অন ডেলিভারিতে অর্ডার সম্পন্ন করে পণ্য বুঝে নিন।",
  },
];

export function LeftOrderGuideSidebar({
  onSelectCategory,
}: {
  onSelectCategory?: (category: string) => void;
}) {
  return (
    <aside className="hidden xl:block w-72 shrink-0">
      <div className="sticky top-24 space-y-4">
        <div className="rounded-3xl border border-amber-400/45 bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 p-4 text-white shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-amber-400/25 pb-3">
            <div>
              <span className="inline-block rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300 border border-amber-400/40">
                ✦ ৫ আঙুলে ৫ নিয়ম
              </span>
              <h2 className="mt-1 text-sm font-black text-white">
                কীভাবে অর্ডার করবেন?
              </h2>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-400 text-base font-black text-emerald-950 shadow-sm">
              ✋
            </span>
          </div>

          {/* Cartoon Hand Illustration with 5 Fingers */}
          <div className="my-3 rounded-2xl border border-amber-400/30 bg-emerald-950/65 p-2.5 flex items-center justify-center">
            <svg
              viewBox="0 0 240 165"
              className="h-36 w-full"
              role="img"
              aria-label="৫ আঙুলে অর্ডার করার নিয়ম কার্টুন"
            >
              {/* Soft background glow */}
              <circle cx="120" cy="88" r="64" fill="#fbbf24" opacity="0.12" />

              {/* Cartoon mascot badge at top-left */}
              <g transform="translate(14, 12)">
                <circle
                  cx="22"
                  cy="22"
                  r="20"
                  fill="#fbbf24"
                  stroke="#064e3b"
                  strokeWidth="2.5"
                />
                {/* Eyes */}
                <circle cx="16" cy="19" r="2.4" fill="#022c22" />
                <circle cx="28" cy="19" r="2.4" fill="#022c22" />
                {/* Smile */}
                <path
                  d="M15 26 Q22 32 29 26"
                  fill="none"
                  stroke="#022c22"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                {/* Cap accent */}
                <path
                  d="M5 14 Q22 2 39 14"
                  fill="#065f46"
                  stroke="#fbbf24"
                  strokeWidth="1.8"
                />
              </g>

              {/* Cartoon Hand with 5 Fingers */}
              <g transform="translate(76, 12)">
                {/* 1. Thumb (Left) */}
                <path
                  d="M14 96 L-6 74 Q-12 67 -5 61 Q1 56 7 62 L25 82 Z"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                {/* 2. Index Finger */}
                <rect
                  x="22"
                  y="18"
                  width="18"
                  height="64"
                  rx="9"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2.6"
                />
                {/* 3. Middle Finger (Tallest) */}
                <rect
                  x="44"
                  y="8"
                  width="19"
                  height="74"
                  rx="9.5"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2.6"
                />
                {/* 4. Ring Finger */}
                <rect
                  x="67"
                  y="16"
                  width="18"
                  height="66"
                  rx="9"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2.6"
                />
                {/* 5. Pinky Finger */}
                <rect
                  x="89"
                  y="32"
                  width="16"
                  height="52"
                  rx="8"
                  fill="#fde68a"
                  stroke="#064e3b"
                  strokeWidth="2.6"
                />

                {/* Palm */}
                <path
                  d="M16 76 Q62 68 106 78 L102 122 Q60 132 20 120 Z"
                  fill="#fcd34d"
                  stroke="#064e3b"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />

                {/* Cuff / Wristband in Brand Emerald + Gold */}
                <rect
                  x="22"
                  y="118"
                  width="78"
                  height="16"
                  rx="6"
                  fill="#047857"
                  stroke="#fbbf24"
                  strokeWidth="2.2"
                />

                {/* Numbered Badges on Fingers (1 to 5) */}
                <circle cx="-2" cy="68" r="9.5" fill="#fbbf24" stroke="#022c22" strokeWidth="1.8" />
                <text x="-2" y="71.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#022c22">
                  ১
                </text>

                <circle cx="31" cy="28" r="9.5" fill="#fbbf24" stroke="#022c22" strokeWidth="1.8" />
                <text x="31" y="31.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#022c22">
                  ২
                </text>

                <circle cx="53.5" cy="19" r="9.5" fill="#fbbf24" stroke="#022c22" strokeWidth="1.8" />
                <text x="53.5" y="22.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#022c22">
                  ৩
                </text>

                <circle cx="76" cy="27" r="9.5" fill="#fbbf24" stroke="#022c22" strokeWidth="1.8" />
                <text x="76" y="30.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#022c22">
                  ৪
                </text>

                <circle cx="97" cy="42" r="9.5" fill="#fbbf24" stroke="#022c22" strokeWidth="1.8" />
                <text x="97" y="45.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#022c22">
                  ৫
                </text>
              </g>
            </svg>
          </div>

          {/* 5 Steps List */}
          <ol className="space-y-2.5">
            {ORDER_STEPS.map((step) => (
              <li
                key={step.finger}
                className="flex items-start gap-2.5 rounded-2xl bg-white/10 p-2.5 border border-amber-400/20 hover:border-amber-400/60 transition"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-emerald-950 shadow-xs">
                  {step.finger}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-amber-300 leading-tight">
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-emerald-50/90">
                    {step.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-3.5 pt-3 border-t border-amber-400/25 flex items-center justify-between gap-2">
            {onSelectCategory ? (
              <button
                type="button"
                onClick={() => onSelectCategory("New Arrivals")}
                className="w-full rounded-xl bg-amber-400 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition cursor-pointer"
              >
                নতুন কালেকশন দেখুন →
              </button>
            ) : (
              <Link
                href="/checkout"
                className="w-full text-center rounded-xl bg-amber-400 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
              >
                অর্ডার পেজে যান →
              </Link>
            )}
          </div>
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
  return (
    <aside className="hidden xl:block w-72 shrink-0">
      <div className="sticky top-24 space-y-4">
        {/* Offer Card 1: Delivery Offer */}
        <div className="rounded-3xl border border-amber-400/50 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-950 p-4 text-white shadow-xl">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-950">
              ডেলিভারি অফার
            </span>
            <span className="text-lg">🚚</span>
          </div>
          <h3 className="mt-2.5 text-base font-black text-amber-300">
            সারাদেশে দ্রুত ক্যাশ অন ডেলিভারি
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-emerald-50/90">
            ময়মনসিংহের ভেতরে মাত্র ৳৬০ এবং ময়মনসিংহের বাইরে ৳১২০ চার্জে নিরাপদ
            ডেলিভারি সুবিধা।
          </p>
          <div className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-[11px] font-bold text-amber-200 border border-amber-400/25">
            ✓ হাতে পেয়ে চেক করে পেমেন্ট করুন
          </div>
        </div>

        {/* Offer Card 2: Combo Pack Highlight */}
        <div className="rounded-3xl border border-emerald-950/20 bg-white p-4 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-emerald-950 px-2.5 py-0.5 text-[10px] font-black text-amber-300">
              কম্বো অফার
            </span>
            <span className="text-xs font-extrabold text-emerald-800">
              SAVE MORE
            </span>
          </div>
          <h3 className="mt-2.5 text-sm font-black text-emerald-950">
            কম্বো প্যাক ও উইন্টার কালেকশন
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            সাশ্রয়ী দামে মানসম্মত কম্বো প্যাক, টি-শার্ট ও ট্রাউজার্স একসাথে
            বেছে নিন।
          </p>
          <div className="mt-3 flex gap-2">
            {onSelectCategory ? (
              <>
                <button
                  type="button"
                  onClick={() => onSelectCategory("Combo Pack")}
                  className="flex-1 rounded-xl bg-emerald-950 py-2 text-[11px] font-extrabold text-amber-300 hover:bg-emerald-900 transition cursor-pointer"
                >
                  Combo Pack
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCategory("Winter Collection")}
                  className="flex-1 rounded-xl border border-emerald-950/20 bg-amber-50 py-2 text-[11px] font-extrabold text-emerald-950 hover:bg-amber-100 transition cursor-pointer"
                >
                  Winter
                </button>
              </>
            ) : (
              <Link
                href="/"
                className="w-full text-center rounded-xl bg-emerald-950 py-2 text-[11px] font-extrabold text-amber-300 hover:bg-emerald-900 transition"
              >
                কালেকশন দেখুন
              </Link>
            )}
          </div>
        </div>

        {/* Offer Card 3: Quick Checkout & Support */}
        <div className="rounded-3xl border border-amber-400/40 bg-gradient-to-r from-amber-400 to-amber-300 p-4 text-emerald-950 shadow-lg">
          <p className="text-[10px] font-black uppercase tracking-wider text-emerald-900">
            দ্রুত চেকআউট ও সাপোর্ট
          </p>
          <h3 className="mt-1 text-sm font-black">
            অর্ডার করতে কোনো সাহায্য লাগবে?
          </h3>
          <p className="mt-1 text-xs font-semibold text-emerald-950/85">
            সাইজ বা অর্ডার নিয়ে যেকোনো প্রশ্ন থাকলে সরাসরি কার্ট বা চেকআউটে গিয়ে
            অর্ডার সম্পন্ন করুন।
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Link
              href="/checkout"
              className="flex-1 text-center rounded-xl bg-emerald-950 py-2 text-xs font-black text-amber-300 hover:bg-emerald-900 transition"
            >
              চেকআউট →
            </Link>
            <Link
              href="/orders"
              className="rounded-xl border border-emerald-950/30 bg-white/75 px-3 py-2 text-xs font-extrabold text-emerald-950 hover:bg-white transition"
            >
              অর্ডার
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}