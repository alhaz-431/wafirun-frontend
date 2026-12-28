"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const STORAGE_KEY = "wafiran_mystery_box_items_v1";
const SYNC_EVENT = "wafiran:mystery-box-updated";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

export interface MysteryBoxOfferItem {
  id: string;
  title: string;
  price: number;
  regularPrice?: number;
  imageUrl?: string;
  productLink?: string;
  isActive?: boolean;
  offerTag?: string;
  offerBadge?: string;
  offerNote?: string;
}

function isMysteryProduct(p: any): boolean {
  if (!p) return false;
  if (p.isMysteryBox === true || p.is_mystery_box === true) return true;

  const catObj = typeof p.category === "object" ? p.category : null;
  const fields = [
    typeof p.category === "string" ? p.category : "",
    catObj?.name || "",
    catObj?.slug || "",
    p.categoryName || "",
    p.badge || "",
    p.name || "",
    p.title || "",
  ]
    .join(" ")
    .toLowerCase();

  return (
    fields.includes("mystery") ||
    fields.includes("mistry") ||
    fields.includes("mystory") ||
    fields.includes("মিস্ট্রি")
  );
}

function extractProducts(raw: any): any[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data?.products)
    ? raw.data.products
    : Array.isArray(raw?.data?.data)
    ? raw.data.data
    : Array.isArray(raw?.products)
    ? raw.products
    : Array.isArray(raw?.data)
    ? raw.data
    : [];
  return Array.isArray(list) ? list : [];
}

function mapProductToMysteryItem(p: any, idx: number): MysteryBoxOfferItem {
  const id = String(p?.id ?? p?._id ?? `mb-${idx}`).trim();
  const title = String(p?.name ?? p?.title ?? "Mystery Box").trim();
  const price = Number(p?.discountPrice ?? p?.price ?? 0);
  const rawRegular = Number(p?.regularPrice ?? p?.compareAtPrice ?? p?.price ?? 0);
  const regularPrice =
    !Number.isNaN(rawRegular) && rawRegular > price ? rawRegular : undefined;

  const imageUrl =
    Array.isArray(p?.images) && p.images.length > 0
      ? p.images[0]
      : p?.image || p?.imageUrl || "/logo.png";

  const discountPercent =
    regularPrice && regularPrice > 0
      ? Math.round(((regularPrice - price) / regularPrice) * 100)
      : 0;

  return {
    id,
    title,
    price: Number.isNaN(price) ? 0 : price,
    regularPrice,
    imageUrl,
    productLink: id ? `/products/${encodeURIComponent(id)}` : "/#products",
    isActive: p?.isActive !== false && p?.inStock !== false,
    offerBadge:
      p?.offerBadge ||
      p?.badge ||
      (discountPercent > 0 ? `-${discountPercent}%` : ""),
  };
}

function readCachedItems(): MysteryBoxOfferItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && item.isActive !== false);
  } catch {
    return [];
  }
}

export default function MysteryBoxSection() {
  const [items, setItems] = useState<MysteryBoxOfferItem[]>([]);

  const loadFromServer = useCallback(async () => {
    const cached = readCachedItems();
    if (cached.length > 0) {
      setItems((prev) => (prev.length > 0 ? prev : cached));
    }

    try {
      const res = await fetch(`${API_BASE}/products`, { cache: "no-store" });
      if (!res.ok) return;

      const json = await res.json();
      const allProducts = extractProducts(json);
      const mysteryProducts = allProducts
        .filter(isMysteryProduct)
        .map(mapProductToMysteryItem)
        .filter((item) => item.isActive !== false);

      if (mysteryProducts.length > 0) {
        setItems(mysteryProducts);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(mysteryProducts));
        } catch {
          // ignore quota errors
        }
      } else if (allProducts.length > 0) {
        // সার্ভারে প্রোডাক্ট আছে কিন্তু মিস্ট্রি বক্স নেই—ক্যাশে খালি করো
        setItems([]);
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
      }
    } catch {
      // cold-start বা নেটওয়ার্ক সমস্যায় cached items রেখে দাও
    }
  }, []);

  useEffect(() => {
    loadFromServer();

    const sync = () => loadFromServer();
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener("storage", sync);

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(SYNC_EVENT);
      bc.onmessage = (e) => {
        if (e?.data === "updated") sync();
      };
    } catch {
      // ignore
    }

    const onVisibility = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", onVisibility);
      bc?.close();
    };
  }, [loadFromServer]);

  if (items.length === 0) return null;

  const activeOfferBanner =
    items.find((i) => i.offerNote)?.offerNote ||
    items.find((i) => i.offerTag)?.offerTag;

  return (
    <section
      id="mystery-box"
      className="scroll-mt-24 rounded-2xl border border-amber-300/70 bg-gradient-to-b from-white via-amber-50/40 to-white p-3 sm:p-4 shadow-sm"
    >
      <style jsx>{`
        @keyframes softGlow {
          0%,
          100% {
            opacity: 0.45;
          }
          50% {
            opacity: 0.95;
          }
        }
        .mb-dot {
          animation: softGlow 2.4s ease-in-out infinite;
        }
      `}</style>

      {/* Compact White-Gold Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="mb-dot h-2 w-2 rounded-full bg-amber-500 shrink-0" />
          <h2 className="text-sm sm:text-lg font-black text-emerald-950 truncate">
            মিস্ট্রি বক্স
          </h2>
          {activeOfferBanner && (
            <span className="rounded-full border border-amber-300 bg-amber-100/80 px-2.5 py-0.5 text-[10px] sm:text-xs font-extrabold text-emerald-950 truncate">
              {activeOfferBanner}
            </span>
          )}
        </div>
        <span className="text-[11px] font-bold text-amber-800">
          {items.length} টি
        </span>
      </div>

      {/* Clean Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {items.map((item) => {
          const hasDiscount =
            item.regularPrice !== undefined && item.regularPrice > item.price;
          const discount = hasDiscount
            ? Math.round(
                ((item.regularPrice! - item.price) / item.regularPrice!) * 100
              )
            : 0;
          const badge =
            item.offerBadge || (discount > 0 ? `-${discount}%` : "");
          const href = item.productLink || "/#products";

          return (
            <Link
              key={item.id}
              href={href}
              className="group flex flex-col overflow-hidden rounded-xl border border-amber-200/90 bg-white transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md"
            >
              <div className="relative aspect-square w-full overflow-hidden bg-amber-50/40">
                <img
                  src={item.imageUrl || "/logo.png"}
                  alt={item.title}
                  className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/logo.png";
                  }}
                />
                {badge && (
                  <span className="absolute left-2 top-2 rounded-md bg-emerald-950/90 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300 border border-amber-300/40">
                    {badge}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-2.5">
                <div>
                  <h3 className="line-clamp-1 text-xs sm:text-sm font-extrabold text-emerald-950">
                    {item.title}
                  </h3>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-sm font-black text-emerald-950">
                      ৳{item.price.toLocaleString("en-IN")}
                    </span>
                    {hasDiscount && (
                      <span className="text-[11px] text-slate-400 line-through">
                        ৳{item.regularPrice!.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2 rounded-lg border border-amber-300 bg-amber-50 py-1 text-center text-[11px] font-extrabold text-emerald-950 group-hover:bg-amber-400 transition-colors">
                  Order Now
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}