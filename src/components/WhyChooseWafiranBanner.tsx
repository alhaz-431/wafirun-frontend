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
    <section className="rounded-2xl border border-emerald-950/15 bg-gradient-to-r from-[#06261d] via-emerald-900 to-[#06261d] px-4 py-4 sm:px-6 sm:py-5 text-white shadow-sm">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center justify-between gap-3 xl:block shrink-0">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
              WafiRan Promise
            </p>
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
              Why Choose <span className="text-amber-300">WafiRan?</span>
            </h2>
            <p className="text-xs text-emerald-100/85">
              ময়মনসিংহ ৳৬০ • বাইরে ৳১২০
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            className="xl:hidden rounded-full bg-amber-400 px-3.5 py-1.5 text-xs font-black text-emerald-950 hover:bg-amber-300 transition cursor-pointer shrink-0"
          >
            {showDetails ? "বন্ধ" : "Details"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1">
          {FEATURES.map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-base">
                {item.icon}
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                  {item.title}
                </p>
                <p className="text-[11px] text-emerald-100/85 leading-snug">
                  {item.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden xl:flex shrink-0">
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            className="rounded-full bg-amber-400 px-4 py-2 text-xs sm:text-sm font-black text-emerald-950 hover:bg-amber-300 transition cursor-pointer whitespace-nowrap"
          >
            {showDetails ? "বন্ধ করুন" : "Learn More →"}
          </button>
        </div>
      </div>

      {showDetails && (
        <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm text-emerald-50">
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
    </section>
  );
}