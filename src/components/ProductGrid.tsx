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
    ? `${selectedCategory.replace(/[-_]+/g, " ")} Products`
    : title;

  return (
    <section className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/70 bg-white px-3.5 py-2.5 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-5 w-1.5 rounded-full bg-amber-400 shrink-0" />
          <h2 className="text-sm sm:text-lg font-black tracking-tight text-emerald-950 capitalize truncate">
            {headingText}
          </h2>
          {!loading && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-950 shrink-0">
              {products.length} টি
            </span>
          )}
        </div>

        {selectedCategory && onResetCategory && (
          <button
            type="button"
            onClick={onResetCategory}
            className="rounded-lg border border-emerald-950/15 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-950 hover:bg-emerald-950 hover:text-amber-300 transition cursor-pointer"
          >
            সব দেখুন
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-72 rounded-2xl border border-amber-200/70 bg-white p-3 animate-pulse space-y-3"
            >
              <div className="h-44 rounded-xl bg-emerald-950/10" />
              <div className="h-3.5 w-3/4 rounded bg-emerald-950/10" />
              <div className="h-8 rounded-xl bg-emerald-950/10" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-amber-300/70 bg-white px-4 py-8 text-center text-sm font-bold text-emerald-950">
          এই ক্যাটাগরিতে কোনো পণ্য পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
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