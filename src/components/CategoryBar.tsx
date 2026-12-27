"use client";

import React, { useMemo, useRef } from "react";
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

function getCategoryVisual(label: string): {
  icon: string;
  ringClass: string;
  hoverAnim: string;
} {
  const key = normalize(label);

  if (
    key.includes("combo") ||
    key.includes("pack") ||
    key.includes("bag") ||
    key.includes("gift") ||
    key.includes("box")
  ) {
    return {
      icon: "🛍️",
      ringClass: "from-amber-100 to-amber-200/80 border-amber-400/70",
      hoverAnim:
        "group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:-rotate-6",
    };
  }

  if (
    key.includes("panjabi") ||
    key.includes("পাঞ্জাবি") ||
    key.includes("kurta")
  ) {
    return {
      icon: "🪔",
      ringClass: "from-emerald-100 to-amber-100 border-emerald-400/60",
      hoverAnim:
        "group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:rotate-3",
    };
  }

  if (
    key.includes("man") ||
    key.includes("men") ||
    key.includes("shirt") ||
    key.includes("formal")
  ) {
    return {
      icon: "👔",
      ringClass: "from-emerald-50 to-amber-100 border-emerald-950/20",
      hoverAnim:
        "group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:rotate-6",
    };
  }

  if (
    key.includes("kids") ||
    key.includes("baby") ||
    key.includes("child") ||
    key.includes("toy")
  ) {
    return {
      icon: "🧸",
      ringClass: "from-amber-50 to-emerald-100 border-amber-400/60",
      hoverAnim:
        "group-hover:-translate-y-1 group-hover:scale-110 group-hover:-rotate-6",
    };
  }

  if (
    key.includes("winter") ||
    key.includes("hoodie") ||
    key.includes("jacket") ||
    key.includes("sweater") ||
    key.includes("শীত")
  ) {
    return {
      icon: "🧥",
      ringClass: "from-emerald-100 to-teal-100 border-emerald-950/20",
      hoverAnim:
        "group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:rotate-3",
    };
  }

  if (
    key.includes("t-shirt") ||
    key.includes("tshirt") ||
    key.includes("tee")
  ) {
    return {
      icon: "👕",
      ringClass: "from-emerald-100 to-amber-50 border-emerald-400/60",
      hoverAnim:
        "group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:-rotate-3",
    };
  }

  if (
    key.includes("ladies") ||
    key.includes("women") ||
    key.includes("dress") ||
    key.includes("saree") ||
    key.includes("three") ||
    key.includes("star")
  ) {
    return {
      icon: "👗",
      ringClass: "from-amber-100 to-emerald-50 border-amber-400/70",
      hoverAnim:
        "group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:rotate-6",
    };
  }

  if (
    key.includes("trouser") ||
    key.includes("pant") ||
    key.includes("jean") ||
    key.includes("jogger")
  ) {
    return {
      icon: "👖",
      ringClass: "from-emerald-50 to-emerald-100 border-emerald-950/20",
      hoverAnim: "group-hover:-translate-y-0.5 group-hover:scale-110",
    };
  }

  if (
    key.includes("new") ||
    key.includes("arrival") ||
    key.includes("trend")
  ) {
    return {
      icon: "✨",
      ringClass: "from-amber-200 to-amber-300 border-amber-500/80",
      hoverAnim:
        "group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:rotate-12",
    };
  }

  if (
    key.includes("shoe") ||
    key.includes("sneaker") ||
    key.includes("sandal")
  ) {
    return {
      icon: "👟",
      ringClass: "from-amber-100 to-emerald-100 border-amber-400/70",
      hoverAnim:
        "group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:-rotate-6",
    };
  }

  if (
    key.includes("watch") ||
    key.includes("cap") ||
    key.includes("accessor")
  ) {
    return {
      icon: "⌚",
      ringClass: "from-amber-100 to-amber-200 border-amber-400/70",
      hoverAnim:
        "group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:rotate-12",
    };
  }

  return {
    icon: "🎒",
    ringClass: "from-emerald-100 to-amber-100 border-emerald-400/60",
    hoverAnim:
      "group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:rotate-3",
  };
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
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeApiCategories = useMemo(() => {
    return (Array.isArray(categories) ? categories : []).filter((c: any) => {
      if (!c) return false;
      if (c.deleted === true || c.isDeleted === true) return false;
      if (c.isActive === false) return false;
      return Boolean(String(c?.name || c?.title || "").trim());
    });
  }, [categories]);

  const visibleCategories = useMemo(() => {
    const items: Array<{ label: string; value: string; fromApi: boolean }> = [];
    const seen = new Set<string>();

    for (const cat of activeApiCategories as any[]) {
      const label = String(cat?.name || cat?.title || "").trim();
      const value = String(cat?.slug || toSlug(label) || label).trim();
      const key = normalize(label);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      items.push({ label, value: value || label, fromApi: true });
    }

    if (items.length === 0 && allowFallback) {
      for (const focused of FOCUSED_WAFIRAN_CATEGORIES) {
        const key = normalize(focused);
        if (!seen.has(key)) {
          seen.add(key);
          items.push({ label: focused, value: toSlug(focused), fromApi: false });
        }
      }
    }

    return items;
  }, [activeApiCategories, allowFallback]);

  const smoothCenterInTrack = (key: string) => {
    const track = trackRef.current;
    const btn = buttonRefs.current[key];
    if (!track || !btn) return;

    if (track.scrollWidth <= track.clientWidth + 4) return;

    const targetLeft =
      btn.offsetLeft - track.clientWidth / 2 + btn.clientWidth / 2;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const clampedLeft = Math.max(0, Math.min(maxScroll, targetLeft));

    const prevSnap = track.style.scrollSnapType;
    track.style.scrollSnapType = "none";

    track.scrollTo({
      left: clampedLeft,
      behavior: "smooth",
    });

    window.setTimeout(() => {
      if (trackRef.current) {
        trackRef.current.style.scrollSnapType = prevSnap || "";
      }
    }, 950);
  };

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

  const handleSelect = (key: string, nextValue: string) => {
    onSelect(nextValue);
    requestAnimationFrame(() => smoothCenterInTrack(key));
    scrollToProductsSection();
  };

  return (
    <section className="mx-auto max-w-7xl px-3 sm:px-4 pt-3 sm:pt-5">
      <div className="rounded-2xl border border-emerald-950/15 bg-gradient-to-r from-emerald-950/[0.03] via-white to-amber-50/60 p-2.5 sm:p-4 shadow-[0_10px_28px_-12px_rgba(6,78,59,0.22)]">
        <div
          ref={trackRef}
          className="grid grid-rows-3 grid-flow-col auto-cols-max sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory scroll-smooth py-0.5 sm:py-0"
        >
          <button
            ref={(el) => {
              buttonRefs.current["__ALL__"] = el;
            }}
            type="button"
            onClick={() => handleSelect("__ALL__", "")}
            aria-pressed={normalizedSelected === ""}
            className={`group snap-start relative overflow-hidden inline-flex w-max shrink-0 items-center gap-1.5 sm:gap-2 rounded-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs font-extrabold transition-all duration-300 ease-out cursor-pointer border active:scale-95 ${
              normalizedSelected === ""
                ? "border-amber-400 bg-gradient-to-r from-emerald-950 to-emerald-900 text-amber-300 shadow-md ring-2 ring-amber-400/40 sm:-translate-y-0.5"
                : "border-emerald-950/15 bg-emerald-50/70 text-emerald-950 hover:border-amber-400/80 hover:bg-emerald-950 hover:text-amber-200 sm:hover:-translate-y-0.5 hover:shadow-sm"
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-lg border bg-gradient-to-br text-xs sm:text-sm transition-all duration-300 ease-out ${
                normalizedSelected === ""
                  ? "border-amber-300 from-amber-300 to-amber-500 text-emerald-950 scale-105 animate-pulse"
                  : "from-emerald-100 to-amber-100 border-emerald-950/10 group-hover:scale-110 group-hover:-rotate-6"
              }`}
            >
              🧭
            </span>
            <span className="whitespace-nowrap">সব ক্যাটাগরি</span>
          </button>

          {visibleCategories.length === 0 ? (
            <span className="px-2 py-1 text-xs font-semibold text-slate-500">
              অ্যাডমিন প্যানেল থেকে ক্যাটাগরি যোগ করলে এখানে দেখাবে।
            </span>
          ) : (
            visibleCategories.map((cat) => {
              const key = normalize(cat.label);
              const active =
                normalizedSelected === key ||
                normalizedSelected === normalize(cat.value) ||
                normalizedSelected === toSlug(cat.label);
              const visual = getCategoryVisual(cat.label);

              return (
                <button
                  key={key}
                  ref={(el) => {
                    buttonRefs.current[key] = el;
                  }}
                  type="button"
                  onClick={() => handleSelect(key, active ? "" : cat.value)}
                  aria-pressed={active}
                  title={cat.fromApi ? "Admin synced category" : undefined}
                  className={`group snap-start relative overflow-hidden inline-flex w-max shrink-0 items-center gap-1.5 sm:gap-2 rounded-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs font-bold transition-all duration-300 ease-out cursor-pointer border active:scale-95 ${
                    active
                      ? "border-amber-400 bg-gradient-to-r from-emerald-950 to-emerald-900 text-amber-300 shadow-md ring-2 ring-amber-400/40 sm:-translate-y-0.5"
                      : "border-emerald-950/15 bg-white text-emerald-950 hover:border-amber-400/80 hover:bg-emerald-950 hover:text-amber-200 sm:hover:-translate-y-0.5 hover:shadow-sm"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-lg border bg-gradient-to-br text-xs sm:text-sm transition-all duration-300 ease-out ${
                      active
                        ? "border-amber-300 from-amber-300 to-amber-500 text-emerald-950 scale-105 animate-pulse"
                        : `${visual.ringClass} ${visual.hoverAnim}`
                    }`}
                  >
                    {visual.icon}
                  </span>
                  <span className="whitespace-nowrap">{cat.label}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}