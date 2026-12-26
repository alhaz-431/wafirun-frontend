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

const CONFETTI_PIECES = [
  { left: "12%", tx: "-28px", ty: "-64px", rot: "-145deg", color: "#fbbf24", delay: "0s" },
  { left: "24%", tx: "-14px", ty: "-78px", rot: "110deg", color: "#fb7185", delay: "0.08s" },
  { left: "36%", tx: "-6px", ty: "-86px", rot: "-85deg", color: "#34d399", delay: "0.14s" },
  { left: "50%", tx: "2px", ty: "-92px", rot: "160deg", color: "#facc15", delay: "0.04s" },
  { left: "63%", tx: "14px", ty: "-84px", rot: "-120deg", color: "#38bdf8", delay: "0.12s" },
  { left: "76%", tx: "26px", ty: "-74px", rot: "140deg", color: "#f97316", delay: "0.06s" },
  { left: "88%", tx: "36px", ty: "-58px", rot: "-170deg", color: "#a78bfa", delay: "0.18s" },
];

const BULB_COLORS = [
  "#ff4d6d",
  "#ffd166",
  "#06d6a0",
  "#4cc9f0",
  "#ff9f1c",
  "#c77dff",
];

export default function MysteryBoxSection() {
  const [items, setItems] = useState<MysteryBoxOfferItem[]>([]);
  const [burstId, setBurstId] = useState<string | null>(null);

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

  const activeOfferBanner = items.find((i) => i.offerNote || i.offerTag)?.offerNote ||
    items.find((i) => i.offerTag)?.offerTag;

  return (
    <section
      id="mystery-box"
      className="scroll-mt-24 relative overflow-hidden rounded-2xl border border-amber-400/50 bg-gradient-to-br from-emerald-950 via-[#062e24] to-emerald-950 p-3.5 sm:p-5 text-white shadow-[0_18px_45px_-12px_rgba(245,158,11,0.35)]"
    >
      <style jsx>{`
        @keyframes bulbGlow {
          0%, 100% {
            opacity: 0.45;
            transform: scale(0.92);
            filter: brightness(0.9);
          }
          50% {
            opacity: 1;
            transform: scale(1.18);
            filter: brightness(1.45);
          }
        }
        @keyframes fireFlicker {
          0%, 100% {
            transform: translateY(0) scaleY(1) scaleX(1);
            opacity: 0.72;
          }
          35% {
            transform: translateY(-4px) scaleY(1.16) scaleX(0.94);
            opacity: 0.95;
          }
          70% {
            transform: translateY(-2px) scaleY(0.92) scaleX(1.06);
            opacity: 0.78;
          }
        }
        @keyframes confettiFly {
          0% {
            opacity: 0;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(0.4);
          }
          18% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate3d(var(--tx), var(--ty), 0) rotate(var(--rot)) scale(1.15);
          }
        }
        @keyframes lidPop {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          50% {
            transform: translateY(-8px) rotate(-6deg);
          }
        }
        .mb-bulb {
          animation: bulbGlow 1.5s ease-in-out infinite;
        }
        .mb-fire {
          animation: fireFlicker 0.85s ease-in-out infinite;
          transform-origin: bottom center;
        }
        .mb-confetti {
          opacity: 0;
        }
        .group:hover .mb-confetti,
        .mb-burst .mb-confetti {
          animation: confettiFly 0.95s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          animation-delay: var(--delay);
        }
        .group:hover .mb-lid,
        .mb-burst .mb-lid {
          animation: lidPop 0.65s ease-in-out infinite;
        }
      `}</style>

      {/* Top Balloon / Festoon Light String */}
      <div
        aria-hidden="true"
        className="pointer-events-none flex items-center justify-around px-2 pb-2"
      >
        {Array.from({ length: 12 }).map((_, idx) => {
          const color = BULB_COLORS[idx % BULB_COLORS.length];
          return (
            <span
              key={idx}
              className="mb-bulb relative h-3 w-2.5 rounded-full"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 12px ${color}, 0 0 22px ${color}`,
                animationDelay: `${(idx % 6) * 0.22}s`,
              }}
            />
          );
        })}
      </div>

      {/* Header + Admin Offer Strip */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-300 border border-amber-400/40">
              🎁 Mystery Box
            </span>
            {activeOfferBanner && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/90 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow">
                🔥 {activeOfferBanner}
              </span>
            )}
          </div>
          <h2 className="mt-1 text-base sm:text-xl font-black tracking-tight text-white">
            মিস্ট্রি বক্স ও স্পেশাল অফার
          </h2>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
        {items.map((item) => {
          const discount =
            item.regularPrice && item.regularPrice > item.price
              ? Math.round(
                  ((item.regularPrice - item.price) / item.regularPrice) * 100
                )
              : 0;

          const offerLabel = item.offerBadge || item.offerTag || (discount > 0 ? `-${discount}%` : "");
          const href = item.productLink || "#products";
          const isBursting = burstId === item.id;

          return (
            <Link
              key={item.id}
              href={href}
              onMouseEnter={() => setBurstId(item.id)}
              onClick={() => {
                setBurstId(item.id);
                window.setTimeout(() => setBurstId(null), 1000);
              }}
              className={`group relative flex flex-col overflow-visible rounded-xl border border-amber-400/40 bg-white text-emerald-950 shadow-[0_0_20px_rgba(251,191,36,0.18)] hover:border-amber-300 hover:shadow-[0_0_30px_rgba(251,146,60,0.48)] transition-all duration-300 ${
                isBursting ? "mb-burst" : ""
              }`}
            >
              {/* Fire / Ember Glow at bottom of card */}
              <div
                aria-hidden="true"
                className="mb-fire pointer-events-none absolute -bottom-2 left-2 right-2 h-5 rounded-full blur-md"
                style={{
                  background:
                    "radial-gradient(circle, rgba(251,191,36,0.85) 0%, rgba(239,68,68,0.55) 55%, transparent 100%)",
                }}
              />

              {/* Confetti / Tinsel Burst when box opens */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/3 z-30 h-20 overflow-visible"
              >
                {CONFETTI_PIECES.map((piece, idx) => (
                  <span
                    key={idx}
                    className="mb-confetti absolute bottom-0 h-2.5 w-1.5 rounded-sm"
                    style={
                      {
                        left: piece.left,
                        backgroundColor: piece.color,
                        "--tx": piece.tx,
                        "--ty": piece.ty,
                        "--rot": piece.rot,
                        "--delay": piece.delay,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>

              <div className="relative aspect-square w-full overflow-hidden rounded-t-xl bg-emerald-50">
                <img
                  src={item.imageUrl || "/logo.png"}
                  alt={item.title}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                />

                {/* Animated Box Lid Ribbon */}
                <div
                  aria-hidden="true"
                  className="mb-lid absolute inset-x-0 top-0 h-3 bg-gradient-to-r from-amber-400 via-rose-500 to-amber-400 shadow-md"
                />

                {offerLabel && (
                  <span className="absolute left-2 top-4 rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white shadow">
                    {offerLabel}
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-2.5">
                <div>
                  <h3 className="line-clamp-2 text-xs font-extrabold text-emerald-950">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">
                      {item.description}
                    </p>
                  )}
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span className="text-sm font-black text-emerald-900">
                      ৳{item.price.toLocaleString("en-IN")}
                    </span>
                    {item.regularPrice && item.regularPrice > item.price && (
                      <span className="text-[11px] text-slate-400 line-through">
                        ৳{item.regularPrice.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 rounded-lg bg-emerald-950 py-1.5 text-center text-[11px] font-extrabold text-amber-300 group-hover:bg-emerald-900 transition">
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