"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Category } from "@/types";

const CATEGORY_IMAGE_MAP_KEY = "wafiran_category_images_v1";

interface CategoryFilterProps {
  categories?: Category[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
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

function readLocalCategoryImages(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CATEGORY_IMAGE_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function resolveCategoryImage(cat: any, imgMap: Record<string, string>): string {
  const direct =
    cat?.image || cat?.imageUrl || cat?.thumbnail || cat?.banner || cat?.iconUrl;
  if (typeof direct === "string" && direct.trim()) return direct.trim();

  const id = String(cat?.id ?? cat?._id ?? "").trim();
  const slug = toSlug(String(cat?.slug || ""));
  const name = normalize(String(cat?.name || cat?.title || ""));

  return (
    (id && imgMap[`id:${id}`]) ||
    (slug && imgMap[`slug:${slug}`]) ||
    (name && imgMap[`name:${name}`]) ||
    ""
  );
}

export default function CategoryFilter({
  categories = [],
  selectedSlug,
  onSelect,
  scrollTargetId = "products-section",
  scrollOffset = 88,
}: CategoryFilterProps) {
  const normalizedSelected = normalize(selectedSlug);
  const [paused, setPaused] = useState(false);
  const [localImages, setLocalImages] = useState<Record<string, string>>({});

  useEffect(() => {
    const syncImages = () => setLocalImages(readLocalCategoryImages());
    syncImages();
    window.addEventListener("storage", syncImages);
    window.addEventListener("wafiran:categories-updated", syncImages);
    return () => {
      window.removeEventListener("storage", syncImages);
      window.removeEventListener("wafiran:categories-updated", syncImages);
    };
  }, []);

  const visibleCategories = useMemo(() => {
    const items: Array<{ label: string; value: string; image: string }> = [];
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
        image: resolveCategoryImage(c, localImages),
      });
    }

    return items;
  }, [categories, localImages]);

  const shouldMarquee = visibleCategories.length >= 2;
  const marqueeItems = shouldMarquee
    ? [...visibleCategories, ...visibleCategories]
    : visibleCategories;

  const handleSelect = (nextValue: string) => {
    onSelect(nextValue);
    const target =
      document.getElementById(scrollTargetId) ||
      document.querySelector('[data-category-products="true"]');
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - scrollOffset;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  };

  return (
    <section
      id="categories"
      className="mx-auto max-w-7xl px-2.5 sm:px-4 pt-2.5 sm:pt-5"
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
          display: grid;
          grid-template-rows: repeat(2, minmax(0, 1fr));
          grid-auto-flow: column;
          grid-auto-columns: max-content;
          width: max-content;
          animation: catSmoothRightToLeft 55s linear infinite;
          will-change: transform;
        }
        @media (min-width: 640px) {
          .cat-marquee-track {
            display: flex;
            animation-duration: 75s;
          }
        }
        .cat-marquee-paused {
          animation-play-state: paused;
        }
      `}</style>

      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
        className="rounded-2xl border border-emerald-950/15 bg-white p-2.5 sm:p-5 shadow-[0_10px_28px_-12px_rgba(6,78,59,0.2)] space-y-2.5 sm:space-y-3 overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs sm:text-lg font-black tracking-wide text-emerald-950 uppercase">
            Our Categories
          </h2>
          <button
            type="button"
            onClick={() => handleSelect("")}
            className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-xs font-extrabold border transition cursor-pointer ${
              normalizedSelected === ""
                ? "border-amber-400 bg-emerald-950 text-amber-300"
                : "border-emerald-950/15 bg-emerald-50 text-emerald-950 hover:bg-emerald-950 hover:text-amber-200"
            }`}
          >
            সব ক্যাটাগরি
          </button>
        </div>

        {visibleCategories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs font-semibold text-slate-500">
            অ্যাডমিন প্যানেল থেকে ক্যাটাগরি যোগ করলে এখানে দেখাবে।
          </div>
        ) : (
          <div className="relative w-full overflow-hidden">
            <div
              className={`${
                shouldMarquee ? "cat-marquee-track" : "flex flex-wrap"
              } ${paused ? "cat-marquee-paused" : ""} gap-2 sm:gap-4 py-0.5`}
            >
              {marqueeItems.map((cat, index) => {
                const key = normalize(cat.label);
                const active =
                  normalizedSelected === key ||
                  normalizedSelected === normalize(cat.value) ||
                  normalizedSelected === toSlug(cat.label);

                return (
                  <button
                    key={`${key}-${index}`}
                    type="button"
                    onClick={() => handleSelect(active ? "" : cat.value)}
                    aria-pressed={active}
                    className={`group relative h-20 w-32 sm:h-40 sm:w-56 shrink-0 overflow-hidden rounded-xl sm:rounded-2xl border text-left transition-all duration-300 cursor-pointer ${
                      active
                        ? "border-amber-400 ring-2 ring-amber-400/60 shadow-lg"
                        : "border-emerald-950/15 hover:border-amber-400 shadow-sm"
                    }`}
                  >
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.label}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-emerald-950 text-[10px] sm:text-xs font-bold text-amber-300/80 px-2 text-center">
                        ছবি দেওয়া হয়নি
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute bottom-1.5 left-1.5 right-1.5 sm:bottom-2.5 sm:left-2.5 sm:right-2.5">
                      <span className="inline-block rounded-md bg-white/95 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-xs font-extrabold text-emerald-950 shadow truncate max-w-full">
                        {cat.label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}