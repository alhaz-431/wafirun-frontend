"use client";

import React from "react";
import { Product } from "@/types";
import ProductCard from "./ProductCard";

interface ProductGridProps {
  products: Product[];
  loading: boolean;
}

export default function ProductGrid({ products, loading }: ProductGridProps) {
  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-3 sm:px-4 py-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 items-stretch">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-[340px] sm:h-[420px] rounded-2xl border border-emerald-950/10 bg-white animate-pulse p-3 flex flex-col gap-3"
            >
              <div className="h-[55%] w-full rounded-xl bg-slate-200" />
              <div className="h-3.5 w-1/2 rounded bg-slate-200" />
              <div className="h-4 w-4/5 rounded bg-slate-200" />
              <div className="mt-auto h-9 w-full rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 text-center">
        <p className="text-sm text-slate-500">কোনো পণ্য পাওয়া যায়নি।</p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-3 sm:px-4 py-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 items-stretch">
        {products.map((product, idx) => {
          const anyProd = product as any;
          const key = String(anyProd?.id ?? anyProd?._id ?? idx);
          return (
            <div key={key} className="h-full min-w-0">
              <ProductCard product={product} />
            </div>
          );
        })}
      </div>
    </section>
  );
}