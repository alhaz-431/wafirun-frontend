"use client";

import React from "react";
import { Product } from "@/types";
import { useStore } from "@/context/StoreContext";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useStore();
  const displayPrice = product.discountPrice ?? product.price;
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price;

  const imgSrc =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images[0]
      : "/logo.png";

  return (
    <div className="flex flex-col justify-between rounded-2xl border bg-white p-3.5 shadow-xs hover:shadow-md transition">
      <div>
        <div className="aspect-square w-full overflow-hidden rounded-xl bg-slate-100 mb-3">
          <img
            src={imgSrc}
            alt={product.name}
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/logo.png";
            }}
          />
        </div>

        <h3 className="font-bold text-sm text-slate-900 line-clamp-2">
          {product.name}
        </h3>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-base font-extrabold text-emerald-900">
            ৳{displayPrice}
          </span>
          {hasDiscount && (
            <span className="text-xs text-slate-400 line-through">
              ৳{product.price}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        disabled={product.stock <= 0}
        onClick={() => addToCart(product, 1)}
        className="mt-3 w-full rounded-xl bg-emerald-800 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:bg-slate-300 disabled:cursor-not-allowed"
      >
        {product.stock > 0 ? "ব্যাগে যোগ করুন" : "স্টক শেষ"}
      </button>
    </div>
  );
}