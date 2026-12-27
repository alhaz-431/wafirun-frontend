"use client";

import React, { useState } from "react";
import Link from "next/link";

const FEATURES = [
  {
    icon: "🛡️",
    title: "Cash on Delivery",
    subtitle: "পণ্য হাতে পেয়ে পেমেন্ট",
    tag: "Zero Risk",
  },
  {
    icon: "⚡",
    title: "Fast Delivery",
    subtitle: "২–৪ কর্মদিবসে ডেলিভারি",
    tag: "Express",
  },
  {
    icon: "🏅",
    title: "Premium Quality",
    subtitle: "যাচাইকৃত প্রোডাক্ট",
    tag: "Verified",
  },
  {
    icon: "🎧",
    title: "Customer Support",
    subtitle: "দ্রুত সাপোর্ট ও ট্র্যাকিং",
    tag: "Live Help",
  },
];

export default function WhyChooseWafiranBanner() {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#051f18] via-emerald-950 to-[#062e23] px-3 py-4 sm:px-7 sm:py-8 text-white shadow-[0_16px_40px_-15px_rgba(6,78,59,0.55)]">
      <style jsx>{`
        @keyframes promiseFloat {
          0%,
          100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-3px);
          }
        }
        @keyframes promiseSweep {
          0% {
            transform: translateX(-140%) skewX(-18deg);
          }
          55%,
          100% {
            transform: translateX(260%) skewX(-18deg);
          }
        }
        .promise-card-float {
          animation: promiseFloat 3.6s ease-in-out infinite;
        }
        .promise-shimmer {
          animation: promiseSweep 3.4s ease-in-out infinite;
        }
      `}</style>

      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl"
      />

      <div className="relative z-10 space-y-4 sm:space-y-6">
        {/* Top Centered Heading Block */}
        <div className="flex flex-col items-center text-center gap-1.5 sm:gap-2 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-0.5 text-[9px] sm:text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
            ✦ WafiRan Promise
          </span>

          <h1 className="text-lg sm:text-3xl font-black tracking-tight text-white leading-tight">
            Why Choose <span className="text-amber-300">WafiRan?</span>
          </h1>

          <p className="text-[11px] sm:text-sm text-emerald-100/90 leading-snug">
            ময়মনসিংহ <strong className="text-amber-300">৳৬০</strong> • বাইরে{" "}
            <strong className="text-amber-300">৳১২০</strong> — নিরাপদ ক্যাশ অন
            ডেলিভারি ও যাচাইকৃত প্রোডাক্ট।
          </p>
        </div>

        {/* 2x2 on Mobile, 4-col on Desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5">
          {FEATURES.map((item, idx) => (
            <div
              key={item.title}
              style={{ animationDelay: `${idx * 0.25}s` }}
              className="promise-card-float group relative overflow-hidden rounded-xl sm:rounded-2xl border border-amber-300/25 bg-gradient-to-b from-white/12 to-white/[0.05] p-3 sm:p-5 text-center backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-amber-300 hover:shadow-[0_14px_30px_-10px_rgba(251,191,36,0.45)] min-w-0"
            >
              <div
                aria-hidden="true"
                className="promise-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-amber-200/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              />

              <div className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2.5">
                <span className="inline-flex rounded-full border border-amber-300/35 bg-emerald-950/70 px-2 py-0.5 text-[8px] sm:text-[10px] font-extrabold tracking-wide text-amber-200">
                  {item.tag}
                </span>

                <div className="flex h-10 w-10 sm:h-14 sm:w-14 items-center justify-center rounded-xl sm:rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-300 to-amber-500 text-lg sm:text-2xl shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                  {item.icon}
                </div>

                <div className="space-y-0.5">
                  <h2 className="text-xs sm:text-base font-black text-white group-hover:text-amber-200 transition-colors leading-tight">
                    {item.title}
                  </h2>
                  <p className="text-[10px] sm:text-xs text-emerald-100/85 leading-snug">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Action Row */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            className="rounded-full bg-amber-400 px-4 py-1.5 sm:px-6 sm:py-2.5 text-[11px] sm:text-sm font-black text-emerald-950 shadow-md transition-all duration-200 hover:bg-amber-300 hover:scale-105 cursor-pointer"
          >
            {showDetails ? "বন্ধ করুন" : "Learn More →"}
          </button>

          <Link
            href="/checkout"
            className="rounded-full border border-amber-300/50 bg-white/10 px-4 py-1.5 sm:px-5 sm:py-2.5 text-[11px] sm:text-sm font-extrabold text-amber-200 transition hover:bg-white/20"
          >
            অর্ডার করুন
          </Link>
        </div>

        {showDetails && (
          <div className="rounded-xl sm:rounded-2xl border border-amber-300/30 bg-emerald-950/70 px-3.5 py-2.5 sm:px-6 sm:py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] sm:text-sm text-emerald-50">
            <p>
              লগইন ছাড়াই চেকআউট করুন এবং{" "}
              <strong className="text-amber-300">Order Code</strong> দিয়ে{" "}
              <Link href="/orders" className="underline text-amber-200">
                অর্ডার ট্র্যাকিং
              </Link>{" "}
              পেজে লাইভ স্ট্যাটাস দেখুন।
            </p>
            <Link
              href="/checkout"
              className="shrink-0 font-extrabold text-amber-300 hover:underline"
            >
              চেকআউটে যান →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}