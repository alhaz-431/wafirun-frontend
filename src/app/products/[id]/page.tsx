"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

const DEFAULT_SIZES = ["M", "L", "XL", "XXL"];
const PRODUCTS_CACHE_KEY = "wafiran_products_cache_v1";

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

function getCachedProduct(productId: string): any | null {
  if (!productId) return null;
  try {
    const raw = localStorage.getItem(PRODUCTS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return (
      parsed.find(
        (item: any) =>
          String(item?.id ?? item?._id ?? item?.slug ?? "") === productId
      ) || null
    );
  } catch {
    return null;
  }
}

function ProductDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = decodeURIComponent(String(params?.id || "")).trim();
  const store = useStore() as any;
  const addToCart = store?.addToCart;

  const initialCached = useMemo(() => getCachedProduct(productId), [productId]);

  const [product, setProduct] = useState<any>(() => initialCached);
  const [loading, setLoading] = useState<boolean>(() => !initialCached && Boolean(productId));
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string>(() => {
    const sizesArr =
      Array.isArray(initialCached?.sizes) && initialCached.sizes.length > 0
        ? initialCached.sizes
        : DEFAULT_SIZES;
    return sizesArr[0] || "L";
  });
  const [qty, setQty] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<"desc" | "howto" | "policy">("desc");
  const [addedMsg, setAddedMsg] = useState<string>("");

  useEffect(() => {
    let active = true;
    const cached = getCachedProduct(productId);

    setAddedMsg("");
    setActiveImageIdx(0);
    setIsZoomOpen(false);
    setQty(1);

    if (cached) {
      setProduct(cached);
      const cachedSizes =
        Array.isArray(cached?.sizes) && cached.sizes.length > 0
          ? cached.sizes
          : DEFAULT_SIZES;
      setSelectedSize(cachedSizes[0] || "L");
      setLoading(false);
    } else if (productId) {
      setLoading(true);
    } else {
      setProduct(null);
      setLoading(false);
      return;
    }

    async function loadProduct() {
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
          if (found) {
            setProduct(found);
            const sizesArr =
              Array.isArray(found?.sizes) && found.sizes.length > 0
                ? found.sizes
                : DEFAULT_SIZES;
            setSelectedSize((prev) => (sizesArr.includes(prev) ? prev : sizesArr[0] || "L"));
          } else if (!cached) {
            setProduct(null);
          }
        }
      } catch (err) {
        console.error("Failed to load product details:", err);
        if (active && !cached) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProduct();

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

  if (loading && !product) {
    return null;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 text-center space-y-4">
        <div className="rounded-3xl border border-emerald-950/10 bg-white p-8 shadow-xs space-y-4">
          <p className="text-base font-extrabold text-slate-900">
            প্রোডাক্টটি পাওয়া যায়নি।
          </p>
          <Link
            href="/"
            className="inline-block rounded-xl bg-emerald-950 px-5 py-2.5 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition"
          >
            হোম পেজে ফিরুন
          </Link>
        </div>
      </div>
    );
  }

  const title = product.title || product.name || "Product";
  const resolvedId = String(product?.id ?? product?._id ?? productId);
  const skuCode =
    product?.sku ||
    product?.code ||
    `WR-${resolvedId.slice(-6).toUpperCase()}`;
  const categoryName =
    typeof product.category === "string"
      ? product.category
      : product.category?.name || "WAFI RAN";

  const basePrice = Number(product.price ?? 0);
  const displayPrice = Number(product.discountPrice ?? product.price ?? 0);
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice > 0 &&
    product.discountPrice < basePrice;

  const discountPercent = hasDiscount
    ? Math.round(((basePrice - displayPrice) / basePrice) * 100)
    : 0;

  const stockCount = Number(product.stock ?? 0);
  const isOutOfStock = stockCount <= 0;
  const currentImg = galleryImages[activeImageIdx] || "/logo.png";

  function buildCartPayload() {
    return {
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
  }

  function handleAddToBag() {
    if (isOutOfStock) return;
    if (typeof addToCart === "function") {
      addToCart(buildCartPayload(), qty);
    }
    setAddedMsg(
      `"${title}" (সাইজ: ${selectedSize}, পরিমাণ: ${qty}) ব্যাগে যুক্ত হয়েছে!`
    );
  }

  function handleOrderNow() {
    if (isOutOfStock) return;
    if (typeof addToCart === "function") {
      addToCart(buildCartPayload(), qty);
    }
    router.push("/checkout");
  }

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 py-5 sm:py-8 space-y-7">
      {/* Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-950/10 bg-emerald-50/50 px-4 py-2.5">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-600">
          <Link href="/" className="text-emerald-950 font-bold hover:underline">
            হোম
          </Link>
          <span>/</span>
          <span className="text-emerald-900 font-semibold">{categoryName}</span>
          <span>/</span>
          <span className="truncate max-w-[180px] sm:max-w-md text-slate-900 font-extrabold">
            {title}
          </span>
        </nav>

        <span className="rounded-full bg-emerald-950 px-3 py-1 text-[11px] font-extrabold text-amber-300">
          ✦ {categoryName}
        </span>
      </div>

      {/* Main Showcase Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 rounded-3xl border border-emerald-950/15 bg-white p-4 sm:p-7 shadow-sm">
        {/* Left Gallery */}
        <div className="lg:col-span-5 space-y-3.5">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-gradient-to-b from-emerald-950/[0.04] to-amber-50/50 border border-emerald-950/10">
            <button
              type="button"
              onClick={() => setIsZoomOpen(true)}
              aria-label="ছবি বড় করে দেখুন"
              className="block h-full w-full cursor-zoom-in text-left"
            >
              <img
                src={currentImg}
                alt={title}
                className="h-full w-full object-cover transition duration-500 hover:scale-[1.04]"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/logo.png";
                }}
              />
            </button>

            <span className="absolute top-3 left-3 rounded-xl bg-emerald-950 px-3 py-1 text-[11px] font-extrabold text-amber-300 border border-amber-400/25">
              SKU: {skuCode}
            </span>

            {hasDiscount && (
              <span className="absolute top-3 right-3 rounded-xl bg-amber-400 px-2.5 py-1 text-[11px] font-black text-emerald-950 shadow-xs">
                -{discountPercent}% OFF
              </span>
            )}

            <button
              type="button"
              onClick={() => setIsZoomOpen(true)}
              className="absolute bottom-3 right-3 rounded-xl bg-emerald-950 px-3.5 py-2 text-xs font-extrabold text-white border border-amber-400/25 shadow-sm hover:bg-emerald-900 transition"
            >
              🔍 বড় ছবি
            </button>
          </div>

          {/* Thumbnails */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {galleryImages.map((imgUrl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`h-20 w-full overflow-hidden rounded-xl border-2 transition ${
                  activeImageIdx === idx
                    ? "border-emerald-950 ring-2 ring-amber-400"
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

        {/* Middle Specs & Actions */}
        <div className="lg:col-span-4 flex flex-col justify-between space-y-5">
          <div className="space-y-3.5">
            <h1 className="text-xl sm:text-2xl font-black text-emerald-950 leading-snug">
              {title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700">
                কোড: {skuCode}
              </span>
              <span className="rounded-lg bg-emerald-50 border border-emerald-900/15 px-2.5 py-1 font-extrabold text-emerald-950">
                কালার: {detectedColor}
              </span>
            </div>

            <div className="rounded-2xl bg-gradient-to-r from-emerald-950/[0.04] to-amber-50/80 border border-emerald-950/10 p-3.5">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-xs font-extrabold text-slate-600">
                  মূল্য:
                </span>
                <span className="text-2xl sm:text-3xl font-black text-emerald-950">
                  ৳{displayPrice.toLocaleString()}
                </span>
                {hasDiscount && (
                  <span className="text-sm font-semibold text-slate-400 line-through">
                    ৳{basePrice.toLocaleString()}
                  </span>
                )}
              </div>

              <div className="mt-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                    isOutOfStock
                      ? "bg-red-100 text-red-800"
                      : "bg-emerald-950 text-amber-300"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isOutOfStock ? "bg-red-500" : "bg-amber-300"
                    }`}
                  />
                  {isOutOfStock
                    ? "স্টক শেষ"
                    : `স্টকে আছে (${stockCount}টি)`}
                </span>
              </div>
            </div>

            {/* Size Selector */}
            <div>
              <p className="text-xs font-extrabold text-slate-800 mb-2">
                সাইজ বেছে নিন:{" "}
                <span className="rounded-md bg-amber-300/40 px-2 py-0.5 text-emerald-950 font-black">
                  {selectedSize}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {sizesList.map((sz) => {
                  const active = selectedSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`min-w-[46px] rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                        active
                          ? "border-emerald-950 bg-emerald-950 text-amber-300 shadow-xs"
                          : "border-slate-300 bg-white text-slate-800 hover:border-emerald-800"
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
                পরিমাণ:
              </p>
              <div className="inline-flex items-center rounded-xl border border-emerald-950/20 bg-slate-50 px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => (q > 1 ? q - 1 : 1))}
                  disabled={isOutOfStock || qty <= 1}
                  className="h-8 w-8 rounded-lg bg-white text-sm font-black text-slate-800 shadow-2xs hover:bg-slate-100 disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-black text-emerald-950">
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
                  className="h-8 w-8 rounded-lg bg-white text-sm font-black text-slate-800 shadow-2xs hover:bg-slate-100 disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="space-y-2.5 pt-2">
            {addedMsg && (
              <div className="rounded-xl border border-emerald-400/50 bg-emerald-50 p-3 text-xs font-extrabold text-emerald-950">
                ✓ {addedMsg}
              </div>
            )}

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAddToBag}
              className="w-full rounded-xl bg-amber-400 py-3.5 text-xs sm:text-sm font-black text-emerald-950 shadow-xs hover:bg-amber-300 disabled:bg-slate-300 disabled:text-slate-600 transition"
            >
              🛒 Add To Cart
            </button>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleOrderNow}
              className="w-full rounded-xl bg-emerald-950 py-3.5 text-xs sm:text-sm font-extrabold text-white shadow-xs hover:bg-emerald-900 disabled:bg-slate-300 transition"
            >
              ✓ এখনই অর্ডার করুন
            </button>
          </div>
        </div>

        {/* Right Emerald-Gold Delivery Card */}
        <div className="lg:col-span-3 space-y-3">
          <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-b from-emerald-950 to-emerald-900 p-4 text-white shadow-xs space-y-3 text-xs">
            <p className="text-[11px] font-black uppercase tracking-wider text-amber-300">
              ✦ ডেলিভারি তথ্য
            </p>

            <div className="flex items-start gap-2.5">
              <span className="text-amber-300 font-black">✓</span>
              <p className="text-emerald-50 leading-relaxed">
                আজই অর্ডার করুন, দ্রুত সময়ের মধ্যে পণ্য হাতে পান
              </p>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="text-amber-300 font-black">✓</span>
              <p className="text-emerald-50 leading-relaxed">
                সারা দেশে ক্যাশ অন ডেলিভারি সুবিধা
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-2.5">
              <span className="text-emerald-100">ময়মনসিংহের ভেতরে</span>
              <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-emerald-950">
                ৳60
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-emerald-100">ময়মনসিংহের বাহিরে</span>
              <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-emerald-950">
                ৳120
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-300/80 bg-amber-50 p-3.5 text-[11px] leading-relaxed text-amber-950">
            <p className="font-extrabold mb-1">রিটার্ন নীতিমালা:</p>
            <p>
              পণ্য রিসিভ করার সময় ডেলিভারিম্যানের সামনে চেক করে নিন। কোনো ত্রুটি বা সমস্যার ক্ষেত্রে আমাদের নীতিমালা অনুযায়ী সহায়তা করা হয়।
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Tabs Section */}
      <div className="rounded-3xl border border-emerald-950/15 bg-white p-4 sm:p-7 shadow-2xs space-y-4">
        <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3.5">
          <button
            type="button"
            onClick={() => setActiveTab("desc")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              activeTab === "desc"
                ? "bg-emerald-950 text-amber-300"
                : "bg-slate-100 text-slate-700 hover:bg-emerald-50"
            }`}
          >
            বিবরণ
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("howto")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              activeTab === "howto"
                ? "bg-emerald-950 text-amber-300"
                : "bg-slate-100 text-slate-700 hover:bg-emerald-50"
            }`}
          >
            কীভাবে অর্ডার করবেন
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("policy")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              activeTab === "policy"
                ? "bg-emerald-950 text-amber-300"
                : "bg-slate-100 text-slate-700 hover:bg-emerald-50"
            }`}
          >
            ডেলিভারি ও রিটার্ন
          </button>
        </div>

        {activeTab === "desc" && (
          <div className="text-xs sm:text-sm leading-relaxed text-slate-700 whitespace-pre-line">
            {product.description ||
              `${title} — প্রিমিয়াম কোয়ালিটি ও আরামদায়ক ব্যবহারের জন্য তৈরি। সাইজ ও পরিমাণ নির্বাচন করে সহজেই অর্ডার করতে পারেন।`}
          </div>
        )}

        {activeTab === "howto" && (
          <div className="space-y-2 text-xs sm:text-sm leading-relaxed text-slate-700">
            <p>১. পছন্দের সাইজ ও পরিমাণ নির্বাচন করুন।</p>
            <p>
              ২. <strong>“এখনই অর্ডার করুন”</strong> বা{" "}
              <strong>“ব্যাগে যোগ করুন”</strong> বাটনে ক্লিক করুন।
            </p>
            <p>
              ৩. আপনার নাম, সচল মোবাইল নম্বর, জেলা ও পূর্ণ ঠিকানা দিয়ে অর্ডার সম্পন্ন করুন।
            </p>
          </div>
        )}

        {activeTab === "policy" && (
          <div className="space-y-2 text-xs sm:text-sm leading-relaxed text-slate-700">
            <p>• ঢাকা সিটির ভেতরে ডেলিভারি চার্জ ৳60 এবং ঢাকার বাইরে ৳120।</p>
            <p>• সাধারণত ২–৪ কার্যদিবসের মধ্যে ডেলিভারি সম্পন্ন হয়।</p>
            <p>• ত্রুটিপূর্ণ বা ভুল পণ্য পেলে দ্রুত আমাদের সাথে যোগাযোগ করুন।</p>
          </div>
        )}
      </div>

      {/* Full-Screen Zoom Lightbox */}
      {isZoomOpen && (
        <div
          onClick={() => setIsZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col items-center justify-center rounded-2xl bg-emerald-950 p-3 sm:p-5 border border-amber-400/30"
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
                      ? "border-amber-400"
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
    <Suspense fallback={null}>
      <ProductDetailsContent />
    </Suspense>
  );
}