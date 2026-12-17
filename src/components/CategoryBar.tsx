"use client";

import React from "react";
import { Category } from "@/types";

export const FOCUSED_WAFIRAN_CATEGORIES = [
  "Man Fashion",
  "Kids Collection",
  "Winter Collection",
  "T-shirt",
  "Ladies Fashion",
  "Combo Pack",
  "Trousers",
  "New Arrivals",
] as const;

interface CategoryFilterProps {
  categories?: Category[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}

export default function CategoryFilter({
  selectedSlug,
  onSelect,
}: CategoryFilterProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-5">
      <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 shadow-[0_8px_24px_-8px_rgba(6,78,59,0.15)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-xl bg-emerald-950 px-4 py-1.5 text-xs sm:text-sm font-black text-amber-300 shadow-xs">
            সব পণ্য
          </span>
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
            ক্যাটাগরিতে ক্লিক করে প্রোডাক্ট দেখুন
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pb-1">
          <button
            type="button"
            onClick={() => onSelect("")}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
              selectedSlug === ""
                ? "bg-emerald-950 text-amber-300 shadow-sm border border-amber-400/50"
                : "border border-emerald-950/15 bg-emerald-950/[0.03] text-emerald-950 hover:border-amber-400 hover:bg-amber-50"
            }`}
          >
            সব ক্যাটাগরি
          </button>

          {FOCUSED_WAFIRAN_CATEGORIES.map((catName) => {
            const active =
              selectedSlug.trim().toLowerCase() === catName.toLowerCase();
            return (
              <button
                key={catName}
                type="button"
                onClick={() => onSelect(catName)}
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-emerald-950 text-amber-300 shadow-sm border border-amber-400/50"
                    : "border border-emerald-950/15 bg-white text-emerald-950 hover:border-amber-400 hover:bg-amber-50"
                }`}
              >
                {catName}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}