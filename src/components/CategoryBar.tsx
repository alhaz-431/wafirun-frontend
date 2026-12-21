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
}

function normalize(val: string): string {
  return val.trim().toLowerCase();
}

export default function CategoryFilter({
  categories = [],
  selectedSlug,
  onSelect,
}: CategoryFilterProps) {
  const normalizedSelected = normalize(selectedSlug);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // API থেকে আসা সক্রিয় ক্যাটাগরিগুলো (deleted/inactive বাদ দিয়ে)
  const activeApiCategories = useMemo(() => {
    return (Array.isArray(categories) ? categories : []).filter((c: any) => {
      if (!c) return false;
      if (c.deleted === true || c.isDeleted === true) return false;
      if (c.isActive === false) return false;
      return Boolean(String(c?.name || "").trim());
    });
  }, [categories]);

  // API-এর ক্যাটাগরিগুলোর নাম/স্লাগ সেট (ডিলিট হলে যেন পুরনো ক্যাশ থেকে না দেখায়)
  const apiNamesSet = useMemo(() => {
    return new Set(activeApiCategories.map((c: any) => normalize(String(c.name))));
  }, [activeApiCategories]);

  // FOCUSED লিস্ট + API-এর নতুন ক্যাটাগরি (কোনো ডুপ্লিকেট ছাড়া)
  const allCategories = useMemo(() => {
    const merged: Array<{ label: string; value: string }> = [];
    const seen = new Set<string>();

    for (const focused of FOCUSED_WAFIRAN_CATEGORIES) {
      const key = normalize(focused);
      if (!seen.has(key)) {
        seen.add(key);
        merged.push({ label: focused, value: focused });
      }
    }

    for (const cat of activeApiCategories as any[]) {
      const name = String(cat?.name || "").trim();
      const slug = String(cat?.slug || name).trim();
      const key = normalize(name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push({ label: name, value: slug || name });
    }

    return merged;
  }, [activeApiCategories]);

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

  const handleSelect = (key: string, nextValue: string) => {
    onSelect(nextValue);
    requestAnimationFrame(() => smoothCenterInTrack(key));
  };

  return (
    <section className="mx-auto max-w-7xl px-3 sm:px-4 pt-3 sm:pt-5">
      <div className="rounded-2xl border border-emerald-950/15 bg-gradient-to-r from-white via-emerald-50/40 to-amber-50/30 p-3 sm:p-4 shadow-[0_10px_28px_-12px_rgba(6,78,59,0.22)]">
        <div
          ref={trackRef}
          className="flex flex-wrap items-center gap-1.5 sm:gap-2 scroll-smooth"
        >
          <button
            ref={(el) => {
              buttonRefs.current["__ALL__"] = el;
            }}
            type="button"
            onClick={() => handleSelect("__ALL__", "")}
            aria-pressed={normalizedSelected === ""}
            className={`group inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs font-extrabold transition-all duration-300 ease-out cursor-pointer border ${
              normalizedSelected === ""
                ? "border-amber-400/80 bg-emerald-950 text-amber-300 shadow-sm ring-2 ring-amber-400/35 scale-[1.02]"
                : "border-emerald-950/15 bg-white text-emerald-950 hover:border-amber-400/70 hover:bg-emerald-950 hover:text-amber-200"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                normalizedSelected === ""
                  ? "bg-amber-300"
                  : "bg-emerald-700/50 group-hover:bg-amber-300"
              }`}
            />
            সব ক্যাটাগরি
          </button>

          {allCategories.map((cat) => {
            const key = normalize(cat.label);
            const active =
              normalizedSelected === key ||
              normalizedSelected === normalize(cat.value);
            const isFromApi = apiNamesSet.has(key);

            return (
              <button
                key={key}
                ref={(el) => {
                  buttonRefs.current[key] = el;
                }}
                type="button"
                onClick={() => handleSelect(key, active ? "" : cat.value)}
                aria-pressed={active}
                title={isFromApi ? "DB synced category" : undefined}
                className={`group inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs font-bold transition-all duration-300 ease-out cursor-pointer border ${
                  active
                    ? "border-amber-400/80 bg-emerald-950 text-amber-300 shadow-sm ring-2 ring-amber-400/35 scale-[1.02]"
                    : "border-emerald-950/15 bg-white text-emerald-950 hover:border-amber-400/70 hover:bg-emerald-950 hover:text-amber-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                    active
                      ? "bg-amber-300"
                      : "bg-emerald-950/25 group-hover:bg-amber-300"
                  }`}
                />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}