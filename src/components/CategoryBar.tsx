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
  categories = [],
  selectedSlug,
  onSelect,
}: CategoryFilterProps) {
  const normalizedSelected = selectedSlug.trim().toLowerCase();

  const extraCategories = categories
    .map((c) => String(c?.name || "").trim())
    .filter(
      (name) =>
        name &&
        !FOCUSED_WAFIRAN_CATEGORIES.some(
          (focused) => focused.toLowerCase() === name.toLowerCase()
        )
    );

  const allCategories = [...FOCUSED_WAFIRAN_CATEGORIES, ...extraCategories];

  return (
    <section className="mx-auto max-w-7xl px-3 sm:px-4 pt-3 sm:pt-5">
      <div className="rounded-2xl border border-emerald-950/15 bg-white/95 p-3 sm:p-4 shadow-[0_10px_28px_-12px_rgba(6,78,59,0.22)]">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => onSelect("")}
            className={`group inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all duration-150 cursor-pointer border ${
              normalizedSelected === ""
                ? "border-amber-400/70 bg-emerald-950 text-amber-300 shadow-sm ring-1 ring-amber-400/30"
                : "border-emerald-950/15 bg-emerald-50/70 text-emerald-950 hover:border-amber-400/70 hover:bg-emerald-950 hover:text-amber-200"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                normalizedSelected === ""
                  ? "bg-amber-300"
                  : "bg-emerald-700/50 group-hover:bg-amber-300"
              }`}
            />
            সব ক্যাটাগরি
          </button>

          {allCategories.map((catName) => {
            const active = normalizedSelected === catName.toLowerCase();
            return (
              <button
                key={catName}
                type="button"
                onClick={() => onSelect(active ? "" : catName)}
                aria-pressed={active}
                className={`group inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all duration-150 cursor-pointer border ${
                  active
                    ? "border-amber-400/70 bg-emerald-950 text-amber-300 shadow-sm ring-1 ring-amber-400/30"
                    : "border-emerald-950/15 bg-white text-emerald-950 hover:border-amber-400/70 hover:bg-emerald-950 hover:text-amber-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors ${
                    active
                      ? "bg-amber-300"
                      : "bg-emerald-950/25 group-hover:bg-amber-300"
                  }`}
                />
                {catName}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}