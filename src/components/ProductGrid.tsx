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
      <section className="mx-auto w-full max-w-[1600px] px-1.5 sm:px-2.5 py-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-2.5 items-stretch">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="h-[320px] sm:h-[380px] rounded-xl border border-emerald-950/10 bg-white animate-pulse p-2 flex flex-col gap-2.5"
            >
              <div className="h-[60%] w-full rounded-lg bg-slate-200" />
              <div className="h-3 w-1/2 rounded bg-slate-200" />
              <div className="h-3.5 w-4/5 rounded bg-slate-200" />
              <div className="mt-auto h-8 w-full rounded-lg bg-slate-200" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return (
      <section className="mx-auto w-full max-w-[1600px] px-3 py-10 text-center">
        <p className="text-sm text-slate-500">কোনো পণ্য পাওয়া যায়নি।</p>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-[1600px] px-1.5 sm:px-2.5 py-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-2.5 items-stretch">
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