"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Product } from "@/types";
import { useStore } from "@/context/StoreContext";

interface NewArrivalsSectionProps {
  products: Product[];
  onSelectCategory?: (slug: string) => void;
}

function getProductImage(product: any): string {
  if (Array.isArray(product?.images) && product.images.length > 0) {
    return product.images[0];
  }
  return product?.image || product?.thumbnail || "/logo.png";
}

function getCategoryText(product: any): string {
  if (typeof product?.category === "string") return product.category;
  return product?.category?.name || product?.category?.slug || "";
}

export default function NewArrivalsSection({
  products,
  onSelectCategory,
}: NewArrivalsSectionProps) {
  const { getItemUnitPrice } = useStore() as any;

  const newItems = useMemo(() => {
    const list = Array.isArray(products) ? products : [];
    if (list.length === 0) return [];

    const flagged = list.filter((p: any) => {
      const cat = getCategoryText(p).toLowerCase();
      return (
        Boolean(p?.isNewArrival) ||
        Boolean(p?.isNew) ||
        cat.includes("new-arrival") ||
        cat.includes("new arrivals")
      );
    });

    const source = flagged.length >= 4 ? flagged : [...list].reverse();
    return source.slice(0, 4);
  }, [products]);

  if (newItems.length === 0) return null;

  return (
    <section className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-emerald-950 via-[#072b22] to-emerald-950 p-3.5 sm:p-5 text-white shadow-[0_14px_32px_-12px_rgba(2,44,34,0.65)] space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-lg leading-none text-amber-400">★</span>
          <h2 className="text-base sm:text-xl font-black tracking-tight text-amber-50">
            New Arrivals
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            if (onSelectCategory) onSelectCategory("new-arrivals");
            const el = document.getElementById("categories");
            el?.scrollIntoView({ behavior: "smooth" });
          }}
          className="text-xs sm:text-sm font-extrabold text-amber-300 hover:text-amber-200 transition cursor-pointer"
        >
          See All →
        </button>
      </div>

      {/* 4 Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {newItems.map((product: any, idx: number) => {
          const id = String(product?.id ?? product?._id ?? idx);
          const name = product?.name || product?.title || "Product";
          const unitPrice =
            typeof getItemUnitPrice === "function"
              ? Number(getItemUnitPrice(product))
              : Number(product?.discountPrice ?? product?.price ?? 0);
          const imgSrc = getProductImage(product);

          return (
            <Link
              key={id}
              href={`/products/${id}`}
              className="group rounded-2xl border border-emerald-400/35 bg-[#06241d]/90 p-3 flex flex-col justify-between hover:border-amber-400/80 transition shadow-sm"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-emerald-950/70 border border-white/10">
                <span className="absolute top-2.5 left-2.5 z-10 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-black text-white shadow">
                  New
                </span>

                <img
                  src={imgSrc}
                  alt={name}
                  className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/logo.png";
                  }}
                />
              </div>

              <div className="mt-3 space-y-1">
                <h3 className="text-sm font-bold text-white line-clamp-1 group-hover:text-amber-300 transition">
                  {name}
                </h3>
                <p className="text-base font-black text-amber-300">
                  ৳{unitPrice.toLocaleString()}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}