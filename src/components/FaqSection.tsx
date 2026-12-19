"use client";

import React, { useState } from "react";
import Link from "next/link";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  icon: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "order-how",
    icon: "🛍️",
    question: "কিভাবে অর্ডার করবেন?",
    answer:
      "পছন্দের প্রোডাক্ট ব্যাগে যোগ করে চেকআউট পেজে যান। লগইন ছাড়াই নাম, ফোন নম্বর, ডেলিভারি জোন ও সম্পূর্ণ ঠিকানা দিয়ে ক্যাশ অন ডেলিভারিতে (COD) অর্ডার কনফার্ম করতে পারবেন।",
  },
  {
    id: "delivery-time",
    icon: "🚚",
    question: "ডেলিভারি কত দিনে পাবো?",
    answer:
      "সাধারণত ২–৪ কর্মদিবসের মধ্যে ডেলিভারি সম্পন্ন হয়। ডেলিভারি চার্জ ময়মনসিংহের ভেতরে ৳৬০ এবং ময়মনসিংহের বাইরে ৳১২০।",
  },
  {
    id: "return-policy",
    icon: "🔄",
    question: "পণ্য রিটার্ন করার নিয়ম কি?",
    answer:
      "ডেলিভারির সময় পার্সেল চেক করে কোনো ত্রুটি, ভুল সাইজ বা ড্যামেজ পেলে দ্রুত আমাদের সাপোর্টে যোগাযোগ করুন। যাচাই সাপেক্ষে এক্সচেঞ্জ বা রিটার্নের ব্যবস্থা করা হয়।",
  },
  {
    id: "track-order",
    icon: "📦",
    question: "অর্ডার করার পর কিভাবে ট্র্যাক করবো?",
    answer:
      "অর্ডার কনফার্মেশনের পর প্রাপ্ত Order Code (যেমন WR-0001) বা ফোন নম্বর কপি করে অর্ডার ট্র্যাকিং পেজে দিলে লাইভ স্ট্যাটাস দেখা যাবে।",
  },
];

export default function FaqSection() {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [showAll, setShowAll] = useState(false);

  const visibleItems = showAll ? FAQ_ITEMS : FAQ_ITEMS.slice(0, 3);

  function toggleItem(id: string) {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleSeeAll() {
    const nextShowAll = !showAll;
    setShowAll(nextShowAll);
    if (nextShowAll) {
      const expanded: Record<string, boolean> = {};
      for (const item of FAQ_ITEMS) expanded[item.id] = true;
      setOpenIds(expanded);
    }
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-amber-400/65 bg-gradient-to-r from-[#041f18] via-emerald-900 to-[#041f18] p-3.5 sm:p-5 text-white shadow-[0_14px_32px_-12px_rgba(2,44,34,0.75)] space-y-3">
      {/* Subtle gold & white glow */}
      <div className="pointer-events-none absolute -left-10 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full bg-amber-400/15 blur-2xl" />
      <div className="pointer-events-none absolute -right-10 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full bg-white/10 blur-2xl" />

      {/* Header */}
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/80 bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 text-sm font-black text-emerald-950 shadow">
            ✉
          </span>
          <h2 className="text-base sm:text-xl font-black tracking-tight text-white">
            Frequently Asked <span className="text-amber-300">Questions</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={handleSeeAll}
          className="text-xs sm:text-sm font-extrabold text-white hover:text-amber-200 transition cursor-pointer"
        >
          {showAll ? "Show Less ↑" : "See All →"}
        </button>
      </div>

      {/* Accordion Rows */}
      <div className="relative space-y-2.5">
        {visibleItems.map((item) => {
          const isOpen = Boolean(openIds[item.id]);
          return (
            <div
              key={item.id}
              className="rounded-xl border border-white/20 bg-white/[0.08] backdrop-blur-[2px] overflow-hidden hover:border-amber-300/75 transition"
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5 text-left cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/30 bg-white/95 text-sm shadow-sm">
                    {item.icon}
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-white truncate">
                    {item.question}
                  </span>
                </span>
                <span
                  className={`shrink-0 flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-white/10 text-lg font-black text-amber-300 leading-none transition-transform duration-200 ${
                    isOpen ? "rotate-45 bg-amber-400 text-emerald-950 border-white/80" : ""
                  }`}
                >
                  +
                </span>
              </button>

              {isOpen && (
                <div className="px-4 pb-3.5 sm:px-5 pt-0.5 text-xs sm:text-sm text-white/90 border-t border-white/15 bg-black/15 leading-relaxed">
                  <p className="pt-2.5">
                    {item.answer}{" "}
                    {item.id === "track-order" && (
                      <Link
                        href="/orders"
                        className="font-extrabold text-amber-300 underline hover:text-amber-200 ml-1"
                      >
                        অর্ডার ট্র্যাক করুন →
                      </Link>
                    )}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}