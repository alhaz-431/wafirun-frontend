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
    <section className="rounded-2xl border border-amber-400/50 bg-gradient-to-br from-[#041f18] via-emerald-950 to-[#06382a] p-4 sm:p-6 text-white shadow-md space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-sm font-black text-emerald-950">
            ✉
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
              Help Center
            </p>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white">
              Frequently Asked <span className="text-amber-300">Questions</span>
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSeeAll}
          className="rounded-full border border-amber-400/60 bg-amber-400/15 px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer shrink-0"
        >
          {showAll ? "Show Less ↑" : "See All →"}
        </button>
      </div>

      <div className="space-y-2.5">
        {visibleItems.map((item) => {
          const isOpen = Boolean(openIds[item.id]);
          return (
            <div
              key={item.id}
              className="rounded-xl border border-amber-400/25 bg-emerald-950/65 overflow-hidden transition hover:border-amber-400/75"
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 border border-amber-400/35 text-sm">
                    {item.icon}
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-white">
                    {item.question}
                  </span>
                </span>
                <span
                  className={`shrink-0 flex h-7 w-7 items-center justify-center rounded-full text-base font-black leading-none transition-transform duration-200 ${
                    isOpen
                      ? "rotate-45 bg-amber-400 text-emerald-950"
                      : "border border-amber-400/50 bg-emerald-900 text-amber-300"
                  }`}
                >
                  +
                </span>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-2.5 text-xs sm:text-sm text-emerald-50 border-t border-amber-400/15 bg-[#031812]/80 leading-relaxed">
                  {item.answer}{" "}
                  {item.id === "track-order" && (
                    <Link
                      href="/orders"
                      className="font-extrabold text-amber-300 underline hover:text-amber-200 ml-1"
                    >
                      অর্ডার ট্র্যাক করুন →
                    </Link>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}