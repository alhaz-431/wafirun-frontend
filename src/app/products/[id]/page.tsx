"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

const DEFAULT_SIZES = ["M", "L", "XL", "XXL"];

function detectColor(product: any): string {
  if (product?.color && String(product.color).trim()) {
    return String(product.color).trim();
  }
  if (Array.isArray(product?.colors) && product.colors.length > 0) {
    return String(product.colors[0]).trim();
  }

  const text = `${product?.title || ""} ${product?.name || ""} ${
    product?.description || ""
  }`.toLowerCase();

  const colorMap: Array<[string, string]> = [
    ["black", "Black"],
    ["কালো", "Black"],
    ["white", "White"],
    ["সাদা", "White"],
    ["green", "Green"],
    ["সবুজ", "Green"],
    ["emerald", "Emerald Green"],
    ["navy", "Navy Blue"],
    ["blue", "Blue"],
    ["নীল", "Blue"],
    ["red", "Red"],
    ["লাল", "Red"],
    ["maroon", "Maroon"],
    ["মেরুন", "Maroon"],
    ["grey", "Grey"],
    ["gray", "Gray"],
    ["olive", "Olive"],
    ["beige", "Beige"],
  ];

  for (const [key, label] of colorMap) {
    if (text.includes(key)) return label;
  }

  return "Standard Color";
}

function extractProductFromResponse(res: any, productId: string): any {
  const candidates = [
    res?.data?.product,
    res?.product,
    res?.data &&
    !Array.isArray(res.data) &&
    !res.data.products &&
    !res.data.data
      ? res.data
      : null,
  ].filter(Boolean);

  for (const item of candidates) {
    const itemId = String(item?.id ?? item?._id ?? item?.slug ?? "");
    if (!productId || itemId === productId || candidates.length === 1) {
      return item;
    }
  }

  const list =
    res?.data?.products ||
    res?.data?.data ||
    (Array.isArray(res?.data) ? res.data : []);

  if (!Array.isArray(list)) return null;

  return (
    list.find(
      (item: any) =>
        String(item?.id ?? item?._id ?? item?.slug ?? "") === productId
    ) || null
  );
}

function ProductDetailsContent() {
  const params = useParams<{ id: string }>();
  const productId = decodeURIComponent(String(params?.id || "")).trim();
  const store = useStore() as any;
  const addToCart = store?.addToCart;

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>("L");
  const [qty, setQty] = useState<number>(1);
  const [addedMsg, setAddedMsg] = useState<string>("");

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      setLoading(true);
      setAddedMsg("");
      try {
        const apiAny = api as any;
        let found: any = null;

        if (productId && typeof apiAny.getProductById === "function") {
          try {
            const singleRes = await apiAny.getProductById(productId);
            found = extractProductFromResponse(singleRes, productId);
          } catch {
            // fallback to list
          }
        }

        if (!found) {
          const res = await api.getProducts();
          found = extractProductFromResponse(res, productId);
        }

        if (active) {
          setProduct(found || null);
          setActiveImageIdx(0);
          setIsZoomOpen(false);
          const sizesArr =
            Array.isArray(found?.sizes) && found.sizes.length > 0
              ? found.sizes
              : DEFAULT_SIZES;
          setSelectedSize(sizesArr[0] || "L");
          setQty(1);
        }
      } catch (err) {
        console.error("Failed to load product details:", err);
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    if (productId) {
      loadProduct();
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    if (!isZoomOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsZoomOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isZoomOpen]);

  const galleryImages = useMemo(() => {
    if (!product) return ["/logo.png"];
    const arr: string[] = [];

    if (
      typeof product.image === "string" &&
      product.image.trim() &&
      !arr.includes(product.image.trim())
    ) {
      arr.push(product.image.trim());
    }

    if (Array.isArray(product.images)) {
      for (const img of product.images) {
        if (
          typeof img === "string" &&
          img.trim() &&
          !arr.includes(img.trim())
        ) {
          arr.push(img.trim());
        }
      }
    }

    if (arr.length === 0) {
      arr.push("/logo.png");
    }

    // একাধিক ছবি না থাকলে একই ছবি দিয়ে অন্তত ৩টি গ্যালারি ভিউ স্লট তৈরি করে, যেন ইউজার মাল্টিপল ভিউ দেখতে পায়
    while (arr.length < 3) {
      arr.push(arr[0]);
    }

    return arr;
  }, [product]);

  const sizesList: string[] = useMemo(() => {
    if (Array.isArray(product?.sizes) && product.sizes.length > 0) {
      return product.sizes;
    }
    return DEFAULT_SIZES;
  }, [product]);

  const detectedColor = useMemo(() => detectColor(product), [product]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm font-semibold text-slate-600">
          Loading product details...
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center space-y-4">
        <p className="text-base font-bold text-slate-800">
          Product not found.
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-950 transition"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const title = product.title || product.name || "Product";
  const resolvedId = String(product?.id ?? product?._id ?? productId);
  const basePrice = Number(product.price ?? 0);
  const displayPrice = Number(product.discountPrice ?? product.price ?? 0);
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice > 0 &&
    product.discountPrice < basePrice;

  const stockCount = Number(product.stock ?? 0);
  const isOutOfStock = stockCount <= 0;
  const currentImg = galleryImages[activeImageIdx] || "/logo.png";

  function handleAddWithOptions() {
    if (isOutOfStock) return;
    const enrichedProduct = {
      ...product,
      id: resolvedId,
      _id: resolvedId,
      name: title,
      title,
      price: basePrice,
      discountPrice: hasDiscount ? displayPrice : undefined,
      selectedSize,
      selectedColor: detectedColor,
    };

    if (typeof addToCart === "function") {
      addToCart(enrichedProduct, qty);
    }

    setAddedMsg(
      `"${title}" (Size: ${selectedSize}, Color: ${detectedColor}, Qty: ${qty}) added to cart!`
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 py-4 sm:py-8">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="text-xs font-bold text-emerald-900 hover:underline"
        >
          ← Back to Shop
        </Link>
        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-900">
          {typeof product.category === "string"
            ? product.category
            : product.category?.name || "WAFI RAN"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-6 shadow-2xs">
        {/* Left: Multiple Photos Gallery + Big Zoom */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative aspect-[4/5] sm:aspect-square max-h-[620px] w-full overflow-hidden rounded-2xl bg-[#f4f3ee] border border-slate-200/70">
            <button
              type="button"
              onClick={() => setIsZoomOpen(true)}
              aria-label="ছবি বড় করে দেখুন"
              className="block h-full w-full cursor-zoom-in text-left"
            >
              <img
                src={currentImg}
                alt={title}
                className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/logo.png";
                }}
              />
            </button>

            <button
              type="button"
              onClick={() => setIsZoomOpen(true)}
              className="absolute bottom-3 right-3 rounded-xl bg-emerald-950/85 px-3 py-1.5 text-xs font-bold text-white shadow-sm backdrop-blur-xs hover:bg-emerald-950 transition"
            >
              🔍 বড় ছবি
            </button>
          </div>

          {/* Multiple Thumbnails */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {galleryImages.map((imgUrl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`h-20 sm:h-24 w-full overflow-hidden rounded-xl border-2 transition ${
                  activeImageIdx === idx
                    ? "border-emerald-900 ring-2 ring-emerald-900/20"
                    : "border-slate-200 opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`${title} photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/logo.png";
                  }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Product Details, Color, Size & Add to Cart */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
              {title}
            </h1>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-2xl font-extrabold text-emerald-900">
                ৳{displayPrice.toLocaleString()}
              </span>
              {hasDiscount && (
                <span className="text-sm font-medium text-slate-400 line-through">
                  ৳{basePrice.toLocaleString()}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  isOutOfStock
                    ? "bg-red-50 text-red-700"
                    : "bg-emerald-50 text-emerald-800"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOutOfStock ? "bg-red-600" : "bg-emerald-600"
                  }`}
                />
                {isOutOfStock ? "Out of Stock" : `In Stock (${stockCount})`}
              </span>
            </div>

            {/* Automatic Detected Color */}
            <div className="rounded-xl border border-emerald-900/15 bg-emerald-50/50 px-3.5 py-2.5 text-xs">
              <span className="font-bold text-slate-700">Color: </span>
              <span className="font-extrabold text-emerald-950">
                {detectedColor}
              </span>
            </div>

            {/* Size Selector */}
            <div>
              <p className="text-xs font-extrabold text-slate-800 mb-2">
                Select Size:{" "}
                <span className="text-emerald-900">{selectedSize}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {sizesList.map((sz) => {
                  const active = selectedSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`min-w-[48px] rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                        active
                          ? "border-emerald-900 bg-emerald-900 text-white shadow-2xs"
                          : "border-slate-200 bg-white text-slate-800 hover:border-emerald-700"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity */}
            <div>
              <p className="text-xs font-extrabold text-slate-800 mb-2">
                Quantity:
              </p>
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => (q > 1 ? q - 1 : 1))}
                  disabled={isOutOfStock || qty <= 1}
                  className="h-8 w-8 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-9 text-center text-sm font-bold text-slate-900">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((q) =>
                      stockCount > 0 && q >= stockCount ? q : q + 1
                    )
                  }
                  disabled={isOutOfStock}
                  className="h-8 w-8 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            {product.description && (
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-extrabold text-slate-800 mb-1">
                  Description:
                </p>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                  {product.description}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2">
            {addedMsg && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-bold text-emerald-950">
                {addedMsg}
              </div>
            )}

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddWithOptions}
              className="w-full rounded-xl bg-emerald-900 py-3 text-sm font-bold text-white hover:bg-emerald-950 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
            >
              {isOutOfStock ? "Out of Stock" : "Add to Cart"}
            </button>
          </div>
        </div>
      </div>

      {/* Full-Screen Large Image Lightbox */}
      {isZoomOpen && (
        <div
          onClick={() => setIsZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col items-center justify-center rounded-2xl bg-slate-950 p-3 sm:p-5 border border-white/15"
          >
            <div className="mb-2.5 flex w-full items-center justify-between gap-2 text-white">
              <p className="truncate text-xs sm:text-sm font-bold">{title}</p>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                className="rounded-lg bg-white/15 px-3 py-1 text-xs font-bold text-white hover:bg-white/25 transition"
              >
                বন্ধ করুন ✕
              </button>
            </div>

            <div className="relative flex max-h-[75vh] w-full items-center justify-center overflow-hidden rounded-xl bg-black/50">
              <img
                src={currentImg}
                alt={title}
                className="max-h-[75vh] w-auto max-w-full object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/logo.png";
                }}
              />
            </div>

            <div className="mt-3 flex items-center gap-2 overflow-x-auto max-w-full pb-1">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    activeImageIdx === idx
                      ? "border-emerald-400"
                      : "border-white/20 opacity-65 hover:opacity-100"
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${title} large ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm font-semibold text-slate-600">
            Loading product details...
          </div>
        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}