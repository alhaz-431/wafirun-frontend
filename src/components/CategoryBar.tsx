"use client";

import React, { useMemo, useState } from "react";
import { Category } from "@/types";

interface CategoryFilterProps {
  categories?: Category[];
  selectedSlug: string;
  onSelect: (slug: string, options?: { scroll?: boolean }) => void;
  scrollTargetId?: string;
  scrollOffset?: number;
}

function normalize(val: string): string {
  return val.trim().toLowerCase();
}

function toSlug(val: string): string {
  return val
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/_/g, "-");
}

function isMysteryCategory(val?: string): boolean {
  const clean = normalize(val || "");
  if (!clean) return false;
  return (
    clean.includes("mystery") ||
    clean.includes("mistry") ||
    clean.includes("মিস্ট্রি")
  );
}

export default function CategoryFilter({
  categories = [],
  selectedSlug,
  onSelect,
  scrollTargetId = "products",
  scrollOffset = 88,
}: CategoryFilterProps) {
  const normalizedSelected = normalize(selectedSlug);
  const [paused, setPaused] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const visibleCategories = useMemo(() => {
    const items: Array<{ label: string; value: string }> = [];
    const seen = new Set<string>();

    for (const cat of Array.isArray(categories) ? categories : []) {
      const c: any = cat;
      if (
        !c ||
        c.deleted === true ||
        c.isDeleted === true ||
        c.isActive === false
      ) {
        continue;
      }
      const label = String(c?.name || c?.title || "").trim();
      const value = String(c?.slug || toSlug(label) || label).trim();
      const key = normalize(label);
      if (!key || seen.has(key)) continue;
      seen.add(key);

      items.push({
        label,
        value: value || label,
      });
    }

    return items;
  }, [categories]);

  const shouldMarquee = visibleCategories.length >= 2;
  const marqueeItems = shouldMarquee
    ? [...visibleCategories, ...visibleCategories]
    : visibleCategories;

  const scrollToTarget = (nextValue?: string) => {
    if (typeof window === "undefined") return;

    const runScroll = () => {
      const target = isMysteryCategory(nextValue)
        ? document.getElementById("mystery-box") ||
          document.getElementById(scrollTargetId) ||
          document.getElementById("products") ||
          document.getElementById("products-section")
        : document.getElementById(scrollTargetId) ||
          document.getElementById("products") ||
          document.getElementById("products-section") ||
          document.querySelector('[data-category-products="true"]');

      if (!target) return;

      const rect = target.getBoundingClientRect();
      const top = rect.top + window.scrollY - scrollOffset;

      window.scrollTo({
        top: Math.max(0, top),
        behavior: "smooth",
      });
    };

    requestAnimationFrame(() => {
      runScroll();
      window.setTimeout(runScroll, 120);
    });
  };

  const handleSelectCategory = (nextValue: string, shouldScroll = true) => {
    onSelect(nextValue, { scroll: false });
    if (shouldScroll) {
      scrollToTarget(nextValue);
    }
  };

  const handleToggleAllCategories = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsExpanded((prev) => !prev);
  };

  const isCategoryActive = (cat: { label: string; value: string }) => {
    const key = normalize(cat.label);
    return (
      normalizedSelected === key ||
      normalizedSelected === normalize(cat.value) ||
      normalizedSelected === toSlug(cat.label)
    );
  };

  return (
    <section
      id="categories"
      className="mx-auto max-w-7xl px-2.5 sm:px-4 pt-2 sm:pt-4"
    >
      <style jsx>{`
        @keyframes catSmoothRightToLeft {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }
        .cat-marquee-track {
          display: flex;
          width: max-content;
          animation: catSmoothRightToLeft 55s linear infinite;
          will-change: transform;
        }
        @media (min-width: 640px) {
          .cat-marquee-track {
            animation-duration: 75s;
          }
        }
        .cat-marquee-paused {
          animation-play-state: paused;
        }
      `}</style>

      {/* Top Marquee Strip */}
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
        className={`border border-amber-300/70 bg-white p-2.5 sm:p-4 shadow-sm space-y-2.5 overflow-hidden transition-colors ${
          isExpanded ? "rounded-t-2xl border-b-0" : "rounded-2xl"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-xs sm:text-base font-black tracking-wide text-emerald-950 uppercase">
              Our Categories
            </h2>
            {normalizedSelected !== "" && (
              <button
                type="button"
                onClick={() => handleSelectCategory("", false)}
                className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-950 hover:bg-amber-200 transition cursor-pointer"
              >
                All Products
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleAllCategories}
            aria-expanded={isExpanded}
            className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-xs font-extrabold border transition cursor-pointer ${
              isExpanded
                ? "border-amber-400 bg-emerald-950 text-amber-300"
                : "border-amber-300 bg-amber-50 text-emerald-950 hover:bg-emerald-950 hover:text-amber-200"
            }`}
          >
            All Categories
          </button>
        </div>

        {visibleCategories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-xs font-semibold text-slate-500">
            অ্যাডমিন প্যানেল থেকে ক্যাটাগরি যোগ করলে এখানে দেখাবে।
          </div>
        ) : (
          <div className="relative w-full overflow-hidden">
            <div
              className={`${
                shouldMarquee ? "cat-marquee-track" : "flex flex-wrap"
              } ${paused ? "cat-marquee-paused" : ""} gap-2 py-0.5`}
            >
              {marqueeItems.map((cat, index) => {
                const active = isCategoryActive(cat);
                return (
                  <button
                    key={`${normalize(cat.label)}-${index}`}
                    type="button"
                    onClick={() =>
                      handleSelectCategory(active ? "" : cat.value, true)
                    }
                    aria-pressed={active}
                    className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-extrabold transition cursor-pointer whitespace-nowrap ${
                      active
                        ? "border-amber-400 bg-emerald-950 text-amber-300 shadow-sm"
                        : "border-amber-200/90 bg-amber-50/50 text-emerald-950 hover:border-amber-400 hover:bg-amber-100/70"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Connected Expanded List */}
      {isExpanded && (
        <div className="rounded-b-2xl border border-t-0 border-amber-300/70 bg-white px-2.5 pb-3.5 pt-2 sm:px-4 sm:pb-4 shadow-sm">
          {visibleCategories.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">
              কোনো ক্যাটাগরি পাওয়া যায়নি।
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {visibleCategories.map((cat) => {
                const active = isCategoryActive(cat);
                return (
                  <button
                    key={normalize(cat.label)}
                    type="button"
                    onClick={() =>
                      handleSelectCategory(active ? "" : cat.value, true)
                    }
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                      active
                        ? "border-amber-400 bg-emerald-950 text-amber-300"
                        : "border-amber-200/90 bg-amber-50/50 text-emerald-950 hover:border-amber-400 hover:bg-amber-100/70"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}