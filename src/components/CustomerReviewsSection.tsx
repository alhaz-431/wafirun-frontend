"use client";

import React, { useState } from "react";

interface ReviewItem {
  id: string;
  name: string;
  location: string;
  rating: number;
  quote: string;
  avatar?: string;
}

const REVIEWS: ReviewItem[] = [
  {
    id: "r1",
    name: "রাকিব ইসলাম",
    location: "ময়মনসিংহ",
    rating: 5,
    quote: "WafiRan থেকে কেনাকাটা করে খুবই সন্তুষ্ট। পণ্য কোয়ালিটি দারুন!",
  },
  {
    id: "r2",
    name: "সাথী আক্তার",
    location: "ঢাকা",
    rating: 5,
    quote: "চমৎকার সার্ভিস এবং দ্রুত ডেলিভারি। ধন্যবাদ WafiRan!",
  },
  {
    id: "r3",
    name: "সানিউল ইসলাম",
    location: "ময়মনসিংহ",
    rating: 5,
    quote: "Best Online Shop in Mymensingh!",
  },
  {
    id: "r4",
    name: "তানভীর আহমেদ",
    location: "খাগড়াছড়ি",
    rating: 5,
    quote: "অর্ডার কোড দিয়ে সহজেই ট্র্যাক করতে পেরেছি, প্যাকেজিংও বেশ ভালো।",
  },
];

export default function CustomerReviewsSection() {
  const [showAll, setShowAll] = useState(false);
  const visibleReviews = showAll ? REVIEWS : REVIEWS.slice(0, 3);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-amber-400/65 bg-gradient-to-r from-[#041f18] via-emerald-900 to-[#041f18] p-3.5 sm:p-5 text-white shadow-[0_14px_32px_-12px_rgba(2,44,34,0.75)] space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400 text-emerald-950 text-xs font-black shadow">
            💬
          </span>
          <h2 className="text-base sm:text-xl font-black tracking-tight text-amber-300">
            Customer Reviews
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="text-xs sm:text-sm font-extrabold text-amber-300 hover:text-amber-200 transition cursor-pointer"
        >
          {showAll ? "Show Less ↑" : "See All →"}
        </button>
      </div>

      {/* Review Cards Grid */}
      <div
        className={`grid gap-3 ${
          showAll
            ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            : "grid-cols-1 md:grid-cols-3"
        }`}
      >
        {visibleReviews.map((review) => (
          <article
            key={review.id}
            className="relative rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#073629] via-[#05261d] to-[#041b14] p-4 flex items-center gap-3.5 shadow-inner hover:border-amber-400/80 transition"
          >
            {/* Avatar / Initials */}
            <div className="relative h-14 w-14 shrink-0 rounded-full border-2 border-amber-400/80 bg-emerald-950 flex items-center justify-center text-base font-black text-amber-300 overflow-hidden">
              {review.avatar ? (
                <img
                  src={review.avatar}
                  alt={review.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                review.name.slice(0, 1)
              )}
            </div>

            {/* Content */}
            <div className="min-w-0 space-y-1">
              <div
                className="flex items-center gap-0.5 text-amber-400 text-xs sm:text-sm leading-none"
                aria-label={`${review.rating} out of 5 stars`}
              >
                {Array.from({ length: review.rating }).map((_, i) => (
                  <span key={i}>★</span>
                ))}
              </div>

              <p className="text-xs sm:text-sm font-semibold text-emerald-50 leading-snug">
                &ldquo;{review.quote}&rdquo;
              </p>

              <p className="text-[11px] font-bold text-amber-200/90 truncate">
                — {review.name}, {review.location}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}