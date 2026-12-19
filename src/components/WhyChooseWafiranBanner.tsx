"use client";

import React, { useState } from "react";
import Link from "next/link";

const FEATURES = [
  {
    icon: "🛡️",
    title: "Cash on Delivery",
    subtitle: "পণ্য হাতে পেয়ে পেমেন্ট",
  },
  {
    icon: "⚡",
    title: "Fast Delivery",
    subtitle: "২–৪ কর্মদিবসে ডেলিভারি",
  },
  {
    icon: "🏅",
    title: "Premium Quality",
    subtitle: "যাচাইকৃত প্রোডাক্ট",
  },
  {
    icon: "🎧",
    title: "Customer Support",
    subtitle: "দ্রুত সাপোর্ট ও ট্র্যাকিং",
  },
];

export default function WhyChooseWafiranBanner() {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-amber-400/65 bg-gradient-to-r from-[#041f18] via-emerald-900 to-[#041f18] px-4 py-3.5 sm:px-6 sm:py-4 text-white shadow-[0_12px_30px_-10px_rgba(2,44,34,0.75)]">
      {/* Subtle gold & white glow */}
      <div className="pointer-events-none absolute -left-10 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full bg-amber-400/15 blur-2xl" />
      <div className="pointer-events-none absolute -right-10 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full bg-white/10 blur-2xl" />

      <div className="relative flex flex-col lg:flex-row items-center justify-between gap-4">
        {/* Heading */}
        <div className="shrink-0 text-center lg:text-left">
          <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
            Why Choose <span className="text-amber-300">WafiRan?</span>
          </h2>
          <p className="text-[11px] font-medium text-white/85">
            ময়মনসিংহ ৳৬০ • বাইরে ৳১২০
          </p>
        </div>

        {/* 4 Trust Pillars */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5 w-full lg:w-auto lg:flex-1 lg:max-w-3xl">
          {FEATURES.map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-2.5 min-w-0 rounded-xl border border-white/20 bg-white/[0.08] px-3 py-2 backdrop-blur-[2px]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/95 text-base shadow-sm">
                {item.icon}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate">
                  {item.title}
                </p>
                <p className="text-[10px] sm:text-[11px] text-white/80 leading-tight truncate">
                  {item.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Learn More Button */}
        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            className="rounded-full border border-white/80 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-4 py-2 text-xs sm:text-sm font-black text-emerald-950 shadow-md hover:brightness-105 transition cursor-pointer"
          >
            {showDetails ? "বন্ধ করুন" : "Learn More →"}
          </button>
        </div>
      </div>

      {showDetails && (
        <div className="relative mt-3 pt-3 border-t border-white/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-white/90">
          <span>
            লগইন ছাড়াই চেকআউট করুন এবং{" "}
            <strong className="text-white underline decoration-amber-300">
              Order Code
            </strong>{" "}
            দিয়ে{" "}
            <Link href="/orders" className="underline text-amber-200">
              অর্ডার ট্র্যাকিং
            </Link>{" "}
            পেজে লাইভ স্ট্যাটাস দেখুন।
          </span>
          <Link
            href="/checkout"
            className="shrink-0 font-extrabold text-white hover:text-amber-200"
          >
            চেকআউটে যান →
          </Link>
        </div>
      )}
    </section>
  );
}