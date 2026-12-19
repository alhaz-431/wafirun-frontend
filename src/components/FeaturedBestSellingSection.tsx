"use client";

import React from "react";
import Link from "next/link";
import { Product } from "@/types";
import { useStore } from "@/context/StoreContext";

interface FeaturedBestSellingSectionProps {
  products: Product[];
  onSelectCategory?: (slug: string) => void;
}

function getProductImage(product: any): string {
  if (Array.isArray(product?.images) && product.images.length > 0) {
    return product.images[0];
  }
  return product?.image || product?.thumbnail || "/logo.png";
}

function getDiscountBadge(price: number, finalPrice: number): string | null {
  if (price > 0 && finalPrice < price) {
    const pct = Math.round(((price - finalPrice) / price) * 100);
    return pct > 0 ? `-${pct}%` : null;
  }
  return null;
}

export default function FeaturedBestSellingSection({
  products,
  onSelectCategory,
}: FeaturedBestSellingSectionProps) {
  const { addToCart, getItemUnitPrice } = useStore() as any;

  const featuredList = Array.isArray(products) ? products.slice(0, 5) : [];
  if (featuredList.length === 0) return null;

  return (
    <section className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-emerald-950 via-[#072b22] to-emerald-950 p-3.5 sm:p-5 text-white shadow-[0_14px_32px_-12px_rgba(2,44,34,0.65)] space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-lg leading-none">🔥</span>
          <h2 className="text-base sm:text-xl font-black tracking-tight text-amber-50">
            Best Selling Products
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            if (onSelectCategory) onSelectCategory("");
            const el = document.getElementById("products");
            el?.scrollIntoView({ behavior: "smooth" });
          }}
          className="text-xs sm:text-sm font-extrabold text-amber-300 hover:text-amber-200 transition cursor-pointer"
        >
          See All →
        </button>
      </div>

      {/* Cards Row / Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {featuredList.map((product: any, idx: number) => {
          const id = String(product?.id ?? product?._id ?? idx);
          const name = product?.name || product?.title || "Product";
          const basePrice = Number(product?.price ?? 0);
          const unitPrice =
            typeof getItemUnitPrice === "function"
              ? Number(getItemUnitPrice(product))
              : Number(product?.discountPrice ?? basePrice);
          const badge = getDiscountBadge(basePrice, unitPrice);
          const imgSrc = getProductImage(product);

          return (
            <div
              key={id}
              className="group rounded-2xl border border-emerald-400/25 bg-[#06241d]/90 p-2.5 sm:p-3 flex flex-col justify-between hover:border-amber-400/75 transition shadow-sm"
            >
              <div className="space-y-2.5">
                {/* Image Box */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-emerald-950/80 border border-white/10">
                  {badge && (
                    <span className="absolute top-2 left-2 z-10 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black text-white shadow">
                      {badge}
                    </span>
                  )}

                  <Link href={`/products/${id}`} className="block h-full w-full">
                    <img
                      src={imgSrc}
                      alt={name}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "/logo.png";
                      }}
                    />
                  </Link>
                </div>

                {/* Title & Price */}
                <div className="space-y-1">
                  <Link href={`/products/${id}`}>
                    <h3 className="text-xs sm:text-sm font-bold text-white line-clamp-1 hover:text-amber-300 transition">
                      {name}
                    </h3>
                  </Link>

                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-amber-300">
                      ৳{unitPrice.toLocaleString()}
                    </span>
                    {basePrice > unitPrice && (
                      <span className="text-[11px] text-emerald-200/55 line-through">
                        ৳{basePrice.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Add to Cart CTA */}
              <button
                type="button"
                onClick={() => addToCart(product, 1)}
                className="mt-3 w-full rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 py-2 text-[11px] sm:text-xs font-black text-emerald-950 shadow hover:brightness-105 transition cursor-pointer"
              >
                🛒 Add to Cart
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}