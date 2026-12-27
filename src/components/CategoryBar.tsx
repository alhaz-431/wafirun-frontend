"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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

const CATEGORY_IMAGE_MAP_KEY = "wafiran_category_images_v1";

interface CategoryFilterProps {
  categories?: Category[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
  /** প্রোডাক্ট সেকশনের DOM id (ডিফল্ট: "products-section") */
  scrollTargetId?: string;
  /** হেডার/স্টিকি বারের জন্য অতিরিক্ত অফসেট (px) */
  scrollOffset?: number;
  /** জরুরি হলে fallback ক্যাটাগরি দেখানোর অপশন (ডিফল্ট: false) */
  allowFallback?: boolean;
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
    "/logo.png"
  );
}

export default function CategoryFilter({
  categories = [],
  selectedSlug,
  onSelect,
  scrollTargetId = "products-section",
  scrollOffset = 88,
  allowFallback = false,
}: CategoryFilterProps) {
  const normalizedSelected = normalize(selectedSlug);
  const trackRef = useRef<HTMLDivElement | null>(null);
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

  const activeApiCategories = useMemo(() => {
    return (Array.isArray(categories) ? categories : []).filter((c: any) => {
      if (!c) return false;
      if (c.deleted === true || c.isDeleted === true) return false;
      if (c.isActive === false) return false;
      return Boolean(String(c?.name || c?.title || "").trim());
    });
  }, [categories]);

  const visibleCategories = useMemo(() => {
    const items: Array<{ label: string; value: string; image: string }> = [];
    const seen = new Set<string>();

    for (const cat of activeApiCategories as any[]) {
      const label = String(cat?.name || cat?.title || "").trim();
      const value = String(cat?.slug || toSlug(label) || label).trim();
      const key = normalize(label);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      items.push({
        label,
        value: value || label,
        image: resolveCategoryImage(cat, localImages),
      });
    }

    if (items.length === 0 && allowFallback) {
      for (const focused of FOCUSED_WAFIRAN_CATEGORIES) {
        const key = normalize(focused);
        if (!seen.has(key)) {
          seen.add(key);
          items.push({
            label: focused,
            value: toSlug(focused),
            image: "/logo.png",
          });
        }
      }
    }

    return items;
  }, [activeApiCategories, allowFallback, localImages]);

  // ডান দিক থেকে বাম দিকে আস্তে আস্তে স্টেপ-বাই-স্টেপ মুভমেন্ট
  useEffect(() => {
    const track = trackRef.current;
    if (!track || visibleCategories.length <= 2 || paused) return;

    const timer = window.setInterval(() => {
      const el = trackRef.current;
      if (!el || el.scrollWidth <= el.clientWidth + 8) return;

      const step = Math.max(180, Math.round(el.clientWidth * 0.45));
      const maxScroll = el.scrollWidth - el.clientWidth;

      if (el.scrollLeft + step >= maxScroll - 4) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step, behavior: "smooth" });
      }
    }, 2600);

    return () => window.clearInterval(timer);
  }, [visibleCategories.length, paused]);

  const scrollToProductsSection = () => {
    if (typeof window === "undefined") return;

    const runScroll = () => {
      const target =
        document.getElementById(scrollTargetId) ||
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

  const handleSelect = (nextValue: string) => {
    onSelect(nextValue);
    scrollToProductsSection();
  };

  return (
    <section className="mx-auto max-w-7xl px-3 sm:px-4 pt-3 sm:pt-5">
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
        className="rounded-2xl border border-emerald-950/15 bg-white p-3 sm:p-5 shadow-[0_10px_28px_-12px_rgba(6,78,59,0.2)] space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-lg font-black tracking-wide text-emerald-950 uppercase">
            Our Categories
          </h2>
          <button
            type="button"
            onClick={() => handleSelect("")}
            className={`rounded-lg px-3 py-1 text-[11px] sm:text-xs font-extrabold border transition cursor-pointer ${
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
          <div
            ref={trackRef}
            className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth pb-1"
          >
            {visibleCategories.map((cat) => {
              const key = normalize(cat.label);
              const active =
                normalizedSelected === key ||
                normalizedSelected === normalize(cat.value) ||
                normalizedSelected === toSlug(cat.label);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelect(active ? "" : cat.value)}
                  aria-pressed={active}
                  className={`group relative h-32 sm:h-40 w-40 sm:w-56 shrink-0 overflow-hidden rounded-2xl border text-left transition-all duration-300 cursor-pointer ${
                    active
                      ? "border-amber-400 ring-2 ring-amber-400/60 shadow-lg"
                      : "border-emerald-950/15 hover:border-amber-400 shadow-sm"
                  }`}
                >
                  <img
                    src={cat.image || "/logo.png"}
                    alt={cat.label}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = "/logo.png";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                    <span className="rounded-md bg-white/95 px-2.5 py-1 text-[11px] sm:text-xs font-extrabold text-emerald-950 shadow truncate">
                      {cat.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}