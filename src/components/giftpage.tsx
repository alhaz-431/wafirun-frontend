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

  const isSingleGift = gifts.length === 1;

  return (
    <section className="mx-auto max-w-7xl px-2.5 sm:px-4 py-5 sm:py-8 overflow-x-clip">
      <style jsx>{`
        @keyframes giftLidOpen {
          0%,
          100% {
            transform: translate(0, 0) rotate(0deg);
          }
          50% {
            transform: translate(-3px, -9px) rotate(-14deg);
          }
        }
        @keyframes redRibbonFly {
          0%,
          100% {
            transform: translate(0, 0) rotate(-6deg) scale(0.95);
            opacity: 0.9;
          }
          50% {
            transform: translate(7px, -11px) rotate(12deg) scale(1.08);
            opacity: 1;
          }
        }
        @keyframes joriBurst {
          0% {
            transform: translate(0, 4px) scale(0.4) rotate(0deg);
            opacity: 0;
          }
          25% {
            opacity: 1;
          }
          100% {
            transform: translate(var(--tx, 10px), var(--ty, -26px)) scale(1.1)
              rotate(220deg);
            opacity: 0;
          }
        }
        @keyframes balloonBob {
          0%,
          100% {
            transform: translateY(0px) rotate(-3deg);
          }
          50% {
            transform: translateY(-7px) rotate(4deg);
          }
        }
        .gift-lid {
          transform-origin: 20px 30px;
          animation: giftLidOpen 2.3s ease-in-out infinite;
        }
        .red-ribbon {
          transform-origin: 42px 26px;
          animation: redRibbonFly 2.1s ease-in-out infinite;
        }
        .jori-piece {
          animation: joriBurst 2.2s ease-out infinite;
        }
        .balloon-item {
          animation: balloonBob 3s ease-in-out infinite;
        }
      `}</style>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
        {/* Left Side: Heading + Subtitle + Corner Animated Gift Box */}
        <div className="lg:col-span-4 relative overflow-hidden rounded-2xl border border-emerald-950/15 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-950 p-3.5 sm:p-5 text-amber-300 shadow-md flex flex-col justify-between">
          <div className="relative z-10 flex items-start justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0">
              <span className="inline-flex rounded-full border border-amber-400/50 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                {gifts.length} টি গিফট
              </span>
              <h2 className="mt-1.5 sm:mt-2 text-base sm:text-xl font-black leading-snug break-words">
                {config.title}
              </h2>
              <p className="mt-1 text-[11px] sm:text-xs text-emerald-100/90 leading-relaxed">
                {config.subtitle}
              </p>
            </div>

            {/* Corner Open Gift Box + Red Ribbon + Jori + 3 Balloons */}
            <div className="relative flex h-14 w-16 sm:h-16 sm:w-20 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-amber-400/40 overflow-hidden">
              <svg
                viewBox="0 0 110 86"
                className="h-14 w-16 sm:h-16 sm:w-20 overflow-hidden"
                aria-hidden="true"
              >
                <g className="balloon-item">
                  <ellipse cx="82" cy="18" rx="8.5" ry="11" fill="#f43f5e" />
                  <path
                    d="M82 29 Q80 41 83 52"
                    stroke="#fde68a"
                    strokeWidth="1.2"
                    fill="none"
                  />
                  <ellipse cx="97" cy="24" rx="7" ry="9.5" fill="#fbbf24" />
                  <path
                    d="M97 33.5 Q99 44 96 54"
                    stroke="#fde68a"
                    strokeWidth="1.1"
                    fill="none"
                  />
                  <ellipse cx="69" cy="25" rx="6.5" ry="9" fill="#34d399" />
                  <path
                    d="M69 34 Q67 44 70 53"
                    stroke="#fde68a"
                    strokeWidth="1.1"
                    fill="none"
                  />
                </g>

                <g className="red-ribbon">
                  <path
                    d="M42 28 C28 9, 15 18, 7 8 C17 20, 28 24, 40 31 Z"
                    fill="#ef4444"
                  />
                  <path
                    d="M46 28 C60 8, 73 16, 82 7 C72 20, 61 24, 48 31 Z"
                    fill="#fb7185"
                  />
                  <circle cx="44" cy="29" r="4" fill="#fef08a" />
                </g>

                <g
                  className="jori-piece"
                  style={
                    {
                      "--tx": "-14px",
                      "--ty": "-26px",
                      animationDelay: "0s",
                    } as React.CSSProperties
                  }
                >
                  <rect
                    x="38"
                    y="34"
                    width="6"
                    height="3"
                    rx="1"
                    fill="#fde047"
                  />
                </g>
                <g
                  className="jori-piece"
                  style={
                    {
                      "--tx": "16px",
                      "--ty": "-28px",
                      animationDelay: "0.45s",
                    } as React.CSSProperties
                  }
                >
                  <circle cx="48" cy="33" r="2.6" fill="#38bdf8" />
                </g>
                <g
                  className="jori-piece"
                  style={
                    {
                      "--tx": "2px",
                      "--ty": "-32px",
                      animationDelay: "0.9s",
                    } as React.CSSProperties
                  }
                >
                  <rect
                    x="42"
                    y="30"
                    width="5"
                    height="3"
                    rx="1"
                    fill="#fb7185"
                  />
                </g>
                <g
                  className="jori-piece"
                  style={
                    {
                      "--tx": "26px",
                      "--ty": "-18px",
                      animationDelay: "1.35s",
                    } as React.CSSProperties
                  }
                >
                  <rect
                    x="52"
                    y="36"
                    width="5"
                    height="2.5"
                    rx="1"
                    fill="#4ade80"
                  />
                </g>

                <g className="gift-lid">
                  <rect
                    x="17"
                    y="27"
                    width="54"
                    height="10"
                    rx="3"
                    fill="#fbbf24"
                  />
                  <rect x="40" y="27" width="8" height="10" fill="#dc2626" />
                </g>

                <rect
                  x="21"
                  y="37"
                  width="46"
                  height="34"
                  rx="4.5"
                  fill="#fef3c7"
                />
                <rect x="40" y="37" width="8" height="34" fill="#dc2626" />
              </svg>
            </div>
          </div>

          <div className="relative z-10 mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-amber-400/20 flex items-center justify-between text-[11px] text-emerald-100/90">
            <span>স্পেশাল গিফট র‍্যাপিং</span>
            <span className="hidden lg:inline font-bold text-amber-300">
              ডান পাশে দেখুন →
            </span>
          </div>
        </div>

        {/* Right Side: Gift Cards (Centered when 1, left-aligned grid when 2+) */}
        <div
          className={`lg:col-span-8 flex min-w-0 ${
            isSingleGift
              ? "items-center justify-center"
              : "items-start justify-start"
          }`}
        >
          <div
            className={
              isSingleGift
                ? "w-full max-w-[280px] sm:max-w-[330px]"
                : "grid w-full grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4"
            }
          >
            {gifts.map((item) => {
              const hasDiscount =
                item.discountPrice !== undefined &&
                item.discountPrice > 0 &&
                item.discountPrice < item.price;
              const displayPrice = hasDiscount
                ? item.discountPrice!
                : item.price;
              const outOfStock = item.stock <= 0;

              return (
                <div
                  key={item.id}
                  className="group flex h-full flex-col justify-between rounded-2xl border border-emerald-950/15 bg-white p-2 sm:p-3 shadow-[0_10px_26px_-8px_rgba(6,78,59,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-amber-400 min-w-0"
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
                          (e.currentTarget as HTMLImageElement).src =
                            "/logo.png";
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
        </div>
      </div>
    </section>
  );
}