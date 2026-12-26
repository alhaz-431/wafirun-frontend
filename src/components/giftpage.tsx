"use client";

import React, { useEffect, useState } from "react";
import { useStore } from "@/context/StoreContext";
import {
  GIFTS_CHANNEL_NAME,
  readGiftSectionConfig,
  readGiftsFromStorage,
  type GiftItem,
  type GiftSectionConfig,
} from "@/app/admin/gift/page";

export default function GiftPage() {
  const store = useStore() as any;
  const addToCart = store?.addToCart;

  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [config, setConfig] = useState<GiftSectionConfig>({
    visibleOnHome: true,
    title: "WafiRan Gift Box & Special Hampers",
    subtitle: "প্রিয়জনের জন্য সাজানো স্পেশাল গিফট কালেকশন",
  });
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    const syncAll = () => {
      setConfig(readGiftSectionConfig());
      const all = readGiftsFromStorage();
      setGifts(all.filter((item) => item && item.showOnHome !== false));
    };

    syncAll();

    window.addEventListener("storage", syncAll);
    window.addEventListener("wafiran-gifts-updated", syncAll);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(GIFTS_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event?.data === "updated") syncAll();
      };
    }

    return () => {
      window.removeEventListener("storage", syncAll);
      window.removeEventListener("wafiran-gifts-updated", syncAll);
      bc?.close();
    };
  }, []);

  const handleAddGift = (item: GiftItem) => {
    if (item.stock <= 0 || typeof addToCart !== "function") return;

    const finalPrice =
      item.discountPrice && item.discountPrice < item.price
        ? item.discountPrice
        : item.price;

    addToCart(
      {
        id: item.id,
        _id: item.id,
        name: item.name,
        title: item.name,
        price: item.price,
        discountPrice:
          item.discountPrice && item.discountPrice < item.price
            ? finalPrice
            : undefined,
        images: [item.image || "/logo.png"],
        isGift: true,
      },
      1
    );

    setAddedId(item.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  if (!config.visibleOnHome || gifts.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-3 sm:px-4 py-6 sm:py-8">
      <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-950/15 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 px-4 py-3 text-amber-300 shadow-md">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400 text-lg text-emerald-950 shadow-sm">
            🎁
          </span>
          <div>
            <h2 className="text-sm sm:text-lg font-black leading-tight">
              {config.title}
            </h2>
            <p className="text-[11px] sm:text-xs text-emerald-100/90">
              {config.subtitle}
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex rounded-full border border-amber-400/60 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200">
          {gifts.length} টি গিফট
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {gifts.map((item) => {
          const hasDiscount =
            item.discountPrice !== undefined &&
            item.discountPrice > 0 &&
            item.discountPrice < item.price;
          const displayPrice = hasDiscount ? item.discountPrice! : item.price;
          const outOfStock = item.stock <= 0;

          return (
            <div
              key={item.id}
              className="group flex h-full flex-col justify-between rounded-2xl border border-emerald-950/15 bg-white p-2 sm:p-3 shadow-[0_10px_26px_-8px_rgba(6,78,59,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-amber-400"
            >
              <div>
                <div className="relative h-32 sm:h-48 w-full overflow-hidden rounded-xl border border-emerald-950/10 bg-emerald-950/[0.04] mb-2">
                  <span className="absolute left-1.5 top-1.5 z-10 rounded-full border border-amber-400/60 bg-emerald-950 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold text-amber-300 shadow-sm">
                    {item.badge || "Gift Ready"}
                  </span>
                  <img
                    src={item.image || "/logo.png"}
                    alt={item.name}
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = "/logo.png";
                    }}
                  />
                </div>

                <h3 className="font-bold text-xs sm:text-sm text-emerald-950 line-clamp-1 sm:line-clamp-2">
                  {item.name}
                </h3>

                {item.description && (
                  <p className="mt-0.5 hidden sm:block text-[11px] text-slate-500 line-clamp-1">
                    {item.description}
                  </p>
                )}

                <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
                  <span className="text-sm sm:text-lg font-black text-emerald-950">
                    ৳{displayPrice.toLocaleString()}
                  </span>
                  {hasDiscount && (
                    <span className="text-[10px] sm:text-xs text-slate-400 line-through">
                      ৳{item.price.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => handleAddGift(item)}
                className="mt-2.5 w-full rounded-xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 py-1.5 sm:py-2 px-2 text-[11px] sm:text-xs font-extrabold text-amber-300 border border-amber-400/40 transition-all hover:from-amber-400 hover:to-amber-300 hover:text-emerald-950 disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
              >
                {outOfStock
                  ? "Out of Stock"
                  : addedId === item.id
                  ? "Added ✓"
                  : "Add Gift"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}