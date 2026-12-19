"use client";

import React, { useState } from "react";

interface ReviewItem {
  id: string;
  name: string;
  location: string;
  rating: number;
  quote: string;
  avatar: string;
}

const REVIEWS: ReviewItem[] = [
  {
    id: "r1",
    name: "রাকিব ইসলাম",
    location: "ময়মনসিংহ",
    rating: 5,
    quote: "WafiRan থেকে কেনাকাটা করে খুবই সন্তুষ্ট। পণ্য কোয়ালিটি দারুন!",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80",
  },
  {
    id: "r2",
    name: "সাথী আক্তার",
    location: "ঢাকা",
    rating: 5,
    quote: "চমৎকার সার্ভিস এবং দ্রুত ডেলিভারি। ধন্যবাদ WafiRan!",
    avatar:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&h=160&q=80",
  },
  {
    id: "r3",
    name: "সানিউল ইসলাম",
    location: "ময়মনসিংহ",
    rating: 5,
    quote: "Best Online Shop in Mymensingh!",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=80",
  },
  {
    id: "r4",
    name: "তানভীর আহমেদ",
    location: "খাগড়াছড়ি",
    rating: 5,
    quote: "অর্ডার কোড দিয়ে সহজেই ট্র্যাক করতে পেরেছি, প্যাকেজিংও বেশ ভালো।",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=160&h=160&q=80",
  },
];

function ReviewAvatar({ review }: { review: ReviewItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative h-14 w-14 shrink-0 rounded-full border-2 border-amber-400 bg-emerald-950 flex items-center justify-center text-base font-black text-amber-300 overflow-hidden shadow-md">
      {!imgFailed && review.avatar ? (
        <img
          src={review.avatar}
          alt={review.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <span>{review.name.slice(0, 1)}</span>
      )}
      <div className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 rounded-tl-sm border-t border-l border-white/60 bg-gradient-to-tr from-amber-400 to-yellow-300" />
    </div>
  );
}

export default function CustomerReviewsSection() {
  const [showAll, setShowAll] = useState(false);
  const visibleReviews = showAll ? REVIEWS : REVIEWS.slice(0, 3);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-amber-400/70 bg-gradient-to-r from-[#041f18] via-emerald-900 to-[#041f18] p-3.5 sm:p-5 text-white shadow-[0_14px_32px_-12px_rgba(2,44,34,0.75)] space-y-3.5">
      {/* Subtle white & gold glow */}
      <div className="pointer-events-none absolute -left-10 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-amber-400/15 blur-2xl" />
      <div className="pointer-events-none absolute -right-10 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-white/15 blur-2xl" />

      {/* Header */}
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/85 bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 text-sm font-black text-emerald-950 shadow">
            💬
          </span>
          <h2 className="text-base sm:text-xl font-black tracking-tight text-white">
            Customer <span className="text-amber-300">Reviews</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs sm:text-sm font-extrabold text-white hover:bg-white/20 hover:text-amber-200 transition cursor-pointer"
        >
          {showAll ? "Show Less ↑" : "See All →"}
        </button>
      </div>

      {/* Review Cards Grid */}
      <div
        className={`relative grid gap-3 ${
          showAll
            ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            : "grid-cols-1 md:grid-cols-3"
        }`}
      >
        {visibleReviews.map((review) => (
          <article
            key={review.id}
            className="relative rounded-2xl border border-white/35 bg-white/[0.14] backdrop-blur-[2px] p-4 flex items-center gap-3.5 shadow-inner hover:border-amber-300/90 hover:bg-white/[0.18] transition"
          >
            <ReviewAvatar review={review} />

            <div className="min-w-0 flex-1 space-y-1">
              <div
                className="flex items-center gap-0.5 text-amber-300 text-xs sm:text-sm leading-none"
                aria-label={`${review.rating} out of 5 stars`}
              >
                {Array.from({ length: review.rating }).map((_, i) => (
                  <span key={i}>★</span>
                ))}
              </div>

              <p className="text-xs sm:text-sm font-semibold text-white leading-snug">
                &ldquo;{review.quote}&rdquo;
              </p>

              <p className="text-[11px] font-bold text-amber-200 truncate">
                — {review.name},{" "}
                <span className="text-white/90">{review.location}</span>
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}