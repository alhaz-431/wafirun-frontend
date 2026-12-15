"use client";

import React, { useEffect, useMemo, useState } from "react";
import { DEFAULT_WAFIRAN_CATEGORIES } from "@/components/CategoryProductBrowser";
import { Category } from "@/types";

const ADMIN_CATEGORIES_STORAGE_KEY = "wafiran_admin_categories_v1";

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
  const [localCats, setLocalCats] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ADMIN_CATEGORIES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setLocalCats(
            parsed
              .map((c: any) =>
                typeof c === "string" ? c : c?.name || c?.title || ""
              )
              .map((s: string) => s.trim())
              .filter(Boolean)
          );
        }
      }
    } catch {
      // ignore storage error
    }
  }, []);

  const mergedCategories = useMemo(() => {
    const map = new Map<string, { id: string; name: string; slug: string }>();

    for (const def of DEFAULT_WAFIRAN_CATEGORIES) {
      map.set(def.name.toLowerCase(), {
        id: def.name,
        name: def.name,
        slug: def.name,
      });
    }

    for (const name of localCats) {
      const key = name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { id: name, name, slug: name });
      }
    }

    for (const cat of categories || []) {
      const catAny = cat as any;
      const name = String(catAny?.name ?? catAny?.title ?? "").trim();
      if (!name) continue;
      const slug = String(catAny?.slug ?? name).trim();
      const id = String(catAny?.id ?? catAny?._id ?? slug);
      map.set(name.toLowerCase(), { id, name, slug });
    }

    return Array.from(map.values());
  }, [categories, localCats]);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-5">
      <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 shadow-[0_8px_24px_-8px_rgba(6,78,59,0.15)] space-y-3">
        <div className="flex items-center justify-between gap-2">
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

          {mergedCategories.map((cat) => {
            const active =
              selectedSlug.toLowerCase() === cat.slug.toLowerCase() ||
              selectedSlug.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelect(cat.name)}
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-emerald-950 text-amber-300 shadow-sm border border-amber-400/50"
                    : "border border-emerald-950/15 bg-white text-emerald-950 hover:border-amber-400 hover:bg-amber-50"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}