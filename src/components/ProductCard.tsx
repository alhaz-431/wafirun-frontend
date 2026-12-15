"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Product } from "@/types";
import { useStore } from "@/context/StoreContext";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useStore();
  const [qty, setQty] = useState<number>(1);
  const [liked, setLiked] = useState<boolean>(false);

  const displayPrice = product.discountPrice ?? product.price;
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price;

  const imgSrc =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images[0]
      : "/logo.png";

  const productAny = product as any;
  const pid = String(productAny.id ?? productAny._id ?? "");
  const detailsHref = pid ? `/products/${encodeURIComponent(pid)}` : "/products";

  const categoryLabel =
    typeof productAny.category === "string"
      ? productAny.category
      : productAny.category?.name || "WAFI RAN";
  const badgeLabel =
    productAny.badge || (hasDiscount ? "Offer" : "New");
  const isOutOfStock = Number(product.stock ?? 0) <= 0;
  const maxStock = Number(product.stock ?? 0);

  function handleDecrease() {
    setQty((prev) => (prev > 1 ? prev - 1 : 1));
  }

  function handleIncrease() {
    setQty((prev) => {
      if (maxStock > 0 && prev >= maxStock) return prev;
      return prev + 1;
    });
  }

  function handleAddToCart() {
    if (isOutOfStock) return;
    addToCart(product, qty);
  }

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-2.5 sm:p-3.5 shadow-2xs transition hover:border-emerald-700/40 hover:shadow-md min-w-0">
      <div>
        {/* Image Box */}
        <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#f4f3ee] mb-2.5 sm:mb-3">
          <span className="absolute left-2 top-2 z-10 max-w-[68%] truncate rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-emerald-950 shadow-2xs">
            {badgeLabel}
          </span>

          <button
            type="button"
            aria-label="পছন্দের তালিকায় রাখুন"
            onClick={() => setLiked((prev) => !prev)}
            className="absolute right-2 top-2 z-10 flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-white/95 text-xs sm:text-sm text-slate-600 shadow-2xs transition hover:text-emerald-800"
          >
            {liked ? "♥" : "♡"}
          </button>

          <Link href={detailsHref} className="block h-full w-full">
            <img
              src={imgSrc}
              alt={product.name}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/logo.png";
              }}
            />
          </Link>
        </div>

        {/* Category & Name */}
        <p className="truncate text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {categoryLabel}
        </p>

        <Link href={detailsHref} className="block mt-0.5">
          <h3 className="font-bold text-sm sm:text-base leading-snug text-slate-900 line-clamp-2 hover:text-emerald-900 transition">
            {product.name}
          </h3>
        </Link>

        {/* Stock Status */}
        <div className="mt-2 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              isOutOfStock
                ? "bg-red-50 text-red-700"
                : "bg-emerald-50 text-emerald-800"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                isOutOfStock ? "bg-red-600" : "bg-emerald-600"
              }`}
            />
            <span>
              {isOutOfStock ? "Out of Stock" : `In Stock (${maxStock})`}
            </span>
          </span>
        </div>

        {/* Price */}
        <div className="mt-2.5 flex flex-wrap items-baseline gap-1.5">
          <span className="text-lg sm:text-xl font-extrabold text-emerald-900">
            ৳{Number(displayPrice).toLocaleString()}
          </span>
          {hasDiscount && (
            <span className="text-xs sm:text-sm text-slate-400 line-through">
              ৳{Number(product.price).toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {/* Quantity + Add to Cart */}
      <div className="mt-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
        <div className="flex items-center justify-between sm:justify-center rounded-xl border border-slate-200 bg-white px-1.5 py-1">
          <button
            type="button"
            onClick={handleDecrease}
            disabled={isOutOfStock || qty <= 1}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            −
          </button>
          <span className="w-7 text-center text-xs sm:text-sm font-bold text-slate-900">
            {qty}
          </span>
          <button
            type="button"
            onClick={handleIncrease}
            disabled={isOutOfStock}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            +
          </button>
        </div>

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={handleAddToCart}
          className="w-full sm:flex-1 whitespace-nowrap rounded-xl bg-emerald-900 py-2 px-2.5 text-xs sm:text-sm font-bold text-white transition hover:bg-emerald-950 disabled:bg-slate-300 disabled:cursor-not-allowed"
        >
          {isOutOfStock ? "Out of Stock" : "Add to Cart"}
        </button>
      </div>
    </div>
  );
}