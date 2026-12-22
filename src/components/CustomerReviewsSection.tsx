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
    <div className="h-11 w-11 shrink-0 rounded-full border-2 border-amber-400 bg-emerald-950 flex items-center justify-center text-sm font-black text-amber-300 overflow-hidden">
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
    </div>
  );
}

export default function CustomerReviewsSection() {
  const [showAll, setShowAll] = useState(false);
  const visibleReviews = showAll ? REVIEWS : REVIEWS.slice(0, 3);

  return (
    <section className="rounded-2xl border border-amber-400/50 bg-gradient-to-br from-[#041f18] via-emerald-950 to-[#06382a] p-4 sm:p-6 text-white shadow-md space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-sm font-black text-emerald-950">
            💬
          </span>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
              Verified Buyers
            </p>
            <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white">
              Customer <span className="text-amber-300">Reviews</span>
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="rounded-full border border-amber-400/60 bg-amber-400/15 px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer shrink-0"
        >
          {showAll ? "Show Less ↑" : "See All →"}
        </button>
      </div>

      <div
        className={`grid gap-3.5 ${
          showAll
            ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
            : "grid-cols-1 md:grid-cols-3"
        }`}
      >
        {visibleReviews.map((review) => (
          <article
            key={review.id}
            className="rounded-xl border border-amber-400/25 bg-emerald-950/65 p-4 flex flex-col justify-between gap-3 hover:border-amber-400/75 transition"
          >
            <div className="space-y-2">
              <div
                className="flex items-center gap-0.5 text-amber-400 text-sm leading-none"
                aria-label={`${review.rating} out of 5 stars`}
              >
                {Array.from({ length: review.rating }).map((_, i) => (
                  <span key={i}>★</span>
                ))}
              </div>
              <p className="text-xs sm:text-sm font-medium text-emerald-50 leading-relaxed">
                &ldquo;{review.quote}&rdquo;
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2.5 border-t border-amber-400/15">
              <ReviewAvatar review={review} />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                  {review.name}
                </p>
                <p className="text-[11px] text-amber-200/85 truncate">
                  {review.location}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}