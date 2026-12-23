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

interface CategoryFilterProps {
  categories?: Category[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}

function normalize(val: string): string {
  return val.trim().toLowerCase();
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
}: CategoryFilterProps) {
  const normalizedSelected = normalize(selectedSlug);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);

  // API থেকে আসা সক্রিয় ক্যাটাগরিগুলো (deleted/inactive বাদ দিয়ে)
  const activeApiCategories = useMemo(() => {
    return (Array.isArray(categories) ? categories : []).filter((c: any) => {
      if (!c) return false;
      if (c.deleted === true || c.isDeleted === true) return false;
      if (c.isActive === false) return false;
      return Boolean(String(c?.name || "").trim());
    });
  }, [categories]);

  // API-এর ক্যাটাগরিগুলোর নাম/স্লাগ সেট
  const apiNamesSet = useMemo(() => {
    return new Set(
      activeApiCategories.map((c: any) => normalize(String(c.name)))
    );
  }, [activeApiCategories]);

  // FOCUSED লিস্ট + API-এর নতুন ক্যাটাগরি (কোনো ডুপ্লিকেট ছাড়া)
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

  // মোবাইলে ২ সারিতে শুরুতে ৫–৬টা মেইন আইটেম স্পষ্ট রাখতে (সব + প্রথম ৫টা ক্যাটাগরি)
  const mobilePrimaryCategories = useMemo(
    () => allCategories.slice(0, 5),
    [allCategories]
  );
  const mobileOverflowCount = Math.max(0, allCategories.length - 5);

  useEffect(() => {
    if (!drawerOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setDrawerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [drawerOpen]);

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
    setDrawerOpen(false);
    requestAnimationFrame(() => smoothCenterInTrack(key));
  };

  return (
    <section
      ref={containerRef}
      className="relative mx-auto max-w-7xl px-3 sm:px-4 pt-3 sm:pt-5"
    >
      <div className="rounded-2xl border border-emerald-950/15 bg-gradient-to-r from-emerald-950/[0.03] via-white to-amber-50/60 p-2.5 sm:p-4 shadow-[0_10px_28px_-12px_rgba(6,78,59,0.22)]">
        {/* Mobile: 2 rows horizontal swipe + matched Emerald/Amber "+N" button */}
        <div className="flex sm:hidden items-stretch gap-1.5">
          <div
            ref={trackRef}
            className="grid flex-1 grid-rows-2 grid-flow-col auto-cols-max items-center gap-1.5 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth py-0.5"
          >
            <button
              type="button"
              onClick={() => handleSelect("__ALL__", "")}
              aria-pressed={normalizedSelected === ""}
              className={`group snap-start inline-flex w-max shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition-all duration-300 cursor-pointer border active:scale-95 ${
                normalizedSelected === ""
                  ? "border-amber-400 bg-gradient-to-r from-emerald-950 to-emerald-900 text-amber-300 shadow-sm ring-2 ring-amber-400/35"
                  : "border-emerald-950/15 bg-emerald-50/70 text-emerald-950 hover:border-amber-400/80 hover:bg-emerald-950 hover:text-amber-200"
              }`}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-amber-400/60 bg-gradient-to-br from-amber-200 to-amber-400 text-emerald-950 text-xs">
                🧭
              </span>
              <span>সব</span>
            </button>

            {mobilePrimaryCategories.map((cat) => {
              const key = normalize(cat.label);
              const active =
                normalizedSelected === key ||
                normalizedSelected === normalize(cat.value);
              const visual = getCategoryVisual(cat.label);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelect(key, active ? "" : cat.value)}
                  aria-pressed={active}
                  className={`group snap-start inline-flex w-max shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-all duration-300 cursor-pointer border active:scale-95 ${
                    active
                      ? "border-amber-400 bg-gradient-to-r from-emerald-950 to-emerald-900 text-amber-300 shadow-sm ring-2 ring-amber-400/35"
                      : "border-emerald-950/15 bg-white text-emerald-950 hover:border-amber-400/80 hover:bg-emerald-950 hover:text-amber-200"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border bg-gradient-to-br text-xs ${
                      active
                        ? "border-amber-300 from-amber-300 to-amber-400 text-emerald-950 animate-pulse"
                        : visual.ringClass
                    }`}
                  >
                    {visual.icon}
                  </span>
                  <span className="whitespace-nowrap">{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Color-matched toggle button for remaining categories */}
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-expanded={drawerOpen}
            className={`inline-flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-2.5 py-1 text-[10px] font-extrabold transition-all cursor-pointer active:scale-95 ${
              drawerOpen
                ? "border-amber-300 bg-gradient-to-b from-amber-400 to-amber-300 text-emerald-950 ring-2 ring-amber-400/40 shadow-sm"
                : "border-amber-400/60 bg-gradient-to-b from-emerald-950 to-emerald-900 text-amber-300 shadow-sm hover:from-amber-400 hover:to-amber-300 hover:text-emerald-950"
            }`}
          >
            <span className="leading-none">
              {drawerOpen ? "বন্ধ" : `+${mobileOverflowCount || "সব"}`}
            </span>
            <span className="text-[9px] leading-none">
              {drawerOpen ? "▲" : "▼"}
            </span>
          </button>
        </div>

        {/* Mobile Drawer: all categories including newly synced DB categories */}
        {drawerOpen && (
          <div className="sm:hidden mt-2.5 pt-2.5 border-t border-emerald-950/15 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => handleSelect("__ALL__", "")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold border cursor-pointer ${
                normalizedSelected === ""
                  ? "border-amber-400 bg-emerald-950 text-amber-300"
                  : "border-emerald-950/15 bg-emerald-50/70 text-emerald-950"
              }`}
            >
              <span>🧭</span>
              <span>সব ক্যাটাগরি</span>
            </button>

            {allCategories.map((cat) => {
              const key = normalize(cat.label);
              const active =
                normalizedSelected === key ||
                normalizedSelected === normalize(cat.value);
              const visual = getCategoryVisual(cat.label);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelect(key, active ? "" : cat.value)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold border cursor-pointer ${
                    active
                      ? "border-amber-400 bg-emerald-950 text-amber-300"
                      : "border-emerald-950/15 bg-white text-emerald-950"
                  }`}
                >
                  <span className="text-xs">{visual.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Desktop / Tablet: full wrapped animated bar */}
        <div className="hidden sm:flex flex-wrap items-center gap-2 scroll-smooth">
          <button
            ref={(el) => {
              buttonRefs.current["__ALL__"] = el;
            }}
            type="button"
            onClick={() => handleSelect("__ALL__", "")}
            aria-pressed={normalizedSelected === ""}
            className={`group relative overflow-hidden inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all duration-300 ease-out cursor-pointer border active:scale-95 ${
              normalizedSelected === ""
                ? "border-amber-400 bg-gradient-to-r from-emerald-950 to-emerald-900 text-amber-300 shadow-md ring-2 ring-amber-400/40 -translate-y-0.5"
                : "border-emerald-950/15 bg-emerald-50/70 text-emerald-950 hover:-translate-y-0.5 hover:border-amber-400/80 hover:bg-emerald-950 hover:text-amber-200 hover:shadow-sm"
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border bg-gradient-to-br text-sm transition-all duration-300 ease-out ${
                normalizedSelected === ""
                  ? "border-amber-300 from-amber-300 to-amber-500 text-emerald-950 scale-105 animate-pulse"
                  : "from-emerald-100 to-amber-100 border-emerald-950/10 group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:-rotate-6"
              }`}
            >
              🧭
            </span>
            <span>সব ক্যাটাগরি</span>
          </button>

          {allCategories.map((cat) => {
            const key = normalize(cat.label);
            const active =
              normalizedSelected === key ||
              normalizedSelected === normalize(cat.value);
            const isFromApi = apiNamesSet.has(key);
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
                title={isFromApi ? "DB synced category" : undefined}
                className={`group relative overflow-hidden inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all duration-300 ease-out cursor-pointer border active:scale-95 ${
                  active
                    ? "border-amber-400 bg-gradient-to-r from-emerald-950 to-emerald-900 text-amber-300 shadow-md ring-2 ring-amber-400/40 -translate-y-0.5"
                    : "border-emerald-950/15 bg-white text-emerald-950 hover:-translate-y-0.5 hover:border-amber-400/80 hover:bg-emerald-950 hover:text-amber-200 hover:shadow-sm"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border bg-gradient-to-br text-sm transition-all duration-300 ease-out ${
                    active
                      ? "border-amber-300 from-amber-300 to-amber-500 text-emerald-950 scale-105 animate-pulse"
                      : `${visual.ringClass} ${visual.hoverAnim}`
                  }`}
                >
                  {visual.icon}
                </span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}