"use client";

import React from "react";
import { Product } from "@/types";
import ProductCard from "./ProductCard";

interface ProductGridProps {
  products: Product[];
  loading?: boolean;
  title?: string;
  selectedCategory?: string;
  onResetCategory?: () => void;
}

export default function ProductGrid({
  products,
  loading = false,
  title = "All Products",
  selectedCategory = "",
  onResetCategory,
}: ProductGridProps) {
  const headingText = selectedCategory
    ? selectedCategory.replace(/[-_]+/g, " ")
    : title;

  return (
    <section className="w-full space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/70 bg-white px-3 py-2 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-4 w-1 rounded-full bg-amber-400 shrink-0" />
          <h2 className="text-xs sm:text-base font-black tracking-tight text-emerald-950 capitalize truncate">
            {headingText}
          </h2>
          {!loading && products.length > 0 && (
            <span className="text-[11px] font-bold text-emerald-800/75 shrink-0">
              ({products.length})
            </span>
          )}
        </div>

        {selectedCategory && onResetCategory && (
          <button
            type="button"
            onClick={onResetCategory}
            className="rounded-lg border border-emerald-950/15 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-950 hover:bg-emerald-950 hover:text-amber-300 transition cursor-pointer"
          >
            সব দেখুন
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-56 rounded-xl border border-amber-200/70 bg-white p-2 animate-pulse space-y-2"
            >
              <div className="h-32 rounded-lg bg-emerald-950/10" />
              <div className="h-3 w-3/4 rounded bg-emerald-950/10" />
              <div className="h-7 rounded-lg bg-emerald-950/10" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-amber-300/70 bg-white px-4 py-6 text-center text-xs sm:text-sm font-bold text-emerald-950">
          এই ক্যাটাগরিতে কোনো পণ্য পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5">
          {products.map((product: any, idx) => (
            <ProductCard
              key={String(product?.id ?? product?._id ?? idx)}
              product={product}
            />
          ))}
        </div>
      )}
    </section>
  );
}