"use client";

import React from "react";
import { Category } from "@/types";

interface CategoryFilterProps {
  categories: Category[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}

export default function CategoryFilter({
  categories,
  selectedSlug,
  onSelect,
}: CategoryFilterProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-6">
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => onSelect("")}
          className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
            selectedSlug === ""
              ? "bg-emerald-800 text-white"
              : "border bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          সব পণ্য
        </button>

        {categories.map((cat) => {
          const active = selectedSlug === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelect(cat.slug)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                active
                  ? "bg-emerald-800 text-white"
                  : "border bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}