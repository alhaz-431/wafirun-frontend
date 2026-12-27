"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { MysteryBoxItem } from "@/app/admin/mystery-box/page";

const STORAGE_KEY = "wafiran_mystery_box_items_v1";
const SYNC_EVENT = "wafiran:mystery-box-updated";

export interface MysteryBoxOfferItem extends MysteryBoxItem {
  offerTag?: string;
  offerBadge?: string;
  offerNote?: string;
}

function readActiveItems(): MysteryBoxOfferItem[] {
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

  useEffect(() => {
    const sync = () => setItems(readActiveItems());
    sync();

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

    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener("storage", sync);
      bc?.close();
    };
  }, []);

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
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3">
        {items.map((item) => {
          const hasDiscount =
            item.regularPrice !== undefined && item.regularPrice > item.price;
          const discount = hasDiscount
            ? Math.round(
                ((item.regularPrice! - item.price) / item.regularPrice!) * 100
              )
            : 0;
          const badge = item.offerBadge || (discount > 0 ? `-${discount}%` : "");
          const href = item.productLink || "#products-section";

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