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

const FEST_BULBS = [
  "#ff4d6d",
  "#ffd166",
  "#06d6a0",
  "#4cc9f0",
  "#ff9f1c",
  "#c77dff",
  "#f43f5e",
  "#facc15",
];

const FLOATING_BALLOONS = [
  { left: "8%", color: "#fb7185", size: "h-5 w-4", delay: "0s", dur: "4.6s" },
  { left: "24%", color: "#fbbf24", size: "h-6 w-5", delay: "1.1s", dur: "5.2s" },
  { left: "52%", color: "#34d399", size: "h-5 w-4", delay: "0.5s", dur: "4.9s" },
  { left: "76%", color: "#38bdf8", size: "h-6 w-5", delay: "1.7s", dur: "5.4s" },
  { left: "90%", color: "#c084fc", size: "h-5 w-4", delay: "0.9s", dur: "4.7s" },
];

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

  const [selectedGift, setSelectedGift] = useState<GiftItem | null>(null);
  const [collectionOpen, setCollectionOpen] = useState(false);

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

  const handleAddGift = (item: GiftItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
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
  const featuredGift = gifts[0];

  return (
    <section className="mx-auto max-w-7xl px-2.5 sm:px-4 py-3 sm:py-4 overflow-x-clip">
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
        @keyframes balloonRise {
          0% {
            transform: translate3d(0, 24px, 0) rotate(-4deg);
            opacity: 0;
          }
          18% {
            opacity: 0.92;
          }
          82% {
            opacity: 0.92;
          }
          100% {
            transform: translate3d(8px, -74px, 0) rotate(6deg);
            opacity: 0;
          }
        }
        @keyframes festoonBlink {
          0%,
          100% {
            opacity: 0.45;
            transform: scale(0.9);
            filter: brightness(0.9);
          }
          50% {
            opacity: 1;
            transform: scale(1.22);
            filter: brightness(1.5);
          }
        }
        @keyframes joriSparkle {
          0%,
          100% {
            opacity: 0.35;
            transform: translateY(0) scale(0.85) rotate(0deg);
          }
          50% {
            opacity: 1;
            transform: translateY(-4px) scale(1.15) rotate(18deg);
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
        .gift-fly-balloon {
          animation-name: balloonRise;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
        .gift-bulb {
          animation: festoonBlink 1.35s ease-in-out infinite;
        }
        .gift-jori-spark {
          animation: joriSparkle 1.6s ease-in-out infinite;
        }
      `}</style>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
        {/* Left Side: Animated Gift Heading Card */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setCollectionOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setCollectionOpen(true);
            }
          }}
          className={`${
            isSingleGift ? "lg:col-span-4" : "lg:col-span-3"
          } relative overflow-hidden rounded-xl sm:rounded-2xl border border-emerald-950/15 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-950 p-3.5 sm:p-4 text-amber-300 shadow-sm flex flex-col justify-between cursor-pointer hover:border-amber-400 transition`}
        >
          {/* Top Festoon Lights on Heading Card */}
          <div
            aria-hidden="true"
            className="pointer-events-none flex items-center justify-around pb-2"
          >
            {FEST_BULBS.map((color, idx) => (
              <span
                key={idx}
                className="gift-bulb h-2 w-1.5 rounded-full"
                style={{
                  backgroundColor: color,
                  boxShadow: `0 0 10px ${color}`,
                  animationDelay: `${idx * 0.16}s`,
                }}
              />
            ))}
          </div>

          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="inline-flex rounded-full border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold text-amber-200">
                {gifts.length} টি গিফট
              </span>
              <h2 className="mt-1.5 text-sm sm:text-lg font-black leading-snug break-words">
                {config.title}
              </h2>
              <p className="mt-0.5 text-[10px] sm:text-xs text-emerald-100/90 leading-snug">
                {config.subtitle}
              </p>
            </div>

            <div className="relative flex h-12 w-14 sm:h-14 sm:w-16 shrink-0 items-center justify-center rounded-lg bg-white/10 border border-amber-400/40 overflow-hidden">
              <svg
                viewBox="0 0 110 86"
                className="h-12 w-14 sm:h-14 sm:w-16 overflow-hidden"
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
                  <rect x="38" y="34" width="6" height="3" rx="1" fill="#fde047" />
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
                  <rect x="42" y="30" width="5" height="3" rx="1" fill="#fb7185" />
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
                  <rect x="52" y="36" width="5" height="2.5" rx="1" fill="#4ade80" />
                </g>

                <g className="gift-lid">
                  <rect x="17" y="27" width="54" height="10" rx="3" fill="#fbbf24" />
                  <rect x="40" y="27" width="8" height="10" fill="#dc2626" />
                </g>

                <rect x="21" y="37" width="46" height="34" rx="4.5" fill="#fef3c7" />
                <rect x="40" y="37" width="8" height="34" fill="#dc2626" />
              </svg>
            </div>
          </div>

          <div className="relative z-10 mt-3 pt-2 border-t border-amber-400/20 flex items-center justify-between text-[10px] sm:text-[11px] text-emerald-100/90">
            <span>স্পেশাল গিফট র‍্যাপিং</span>
            <span className="font-extrabold text-amber-300 underline underline-offset-2">
              সব গিফট খুলুন →
            </span>
          </div>
        </div>

        {/* Center/Right: Gift Cards (Mobile: 2 boxes grid, Desktop: 3 columns) */}
        <div
          className={
            isSingleGift
              ? "lg:col-span-5"
              : "lg:col-span-9 grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5"
          }
        >
          {gifts.map((item, cardIdx) => {
            const hasDiscount =
              item.discountPrice !== undefined &&
              item.discountPrice > 0 &&
              item.discountPrice < item.price;
            const displayPrice = hasDiscount ? item.discountPrice! : item.price;
            const outOfStock = item.stock <= 0;

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedGift(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedGift(item);
                  }
                }}
                className="group relative flex h-full flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-emerald-950/15 bg-white p-2.5 sm:p-3 shadow-[0_8px_20px_-10px_rgba(6,78,59,0.14)] transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-400 min-w-0 cursor-pointer"
              >
                {/* Floating Balloons on Card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
                >
                  {FLOATING_BALLOONS.slice(0, 3).map((b, bIdx) => (
                    <span
                      key={bIdx}
                      className={`gift-fly-balloon absolute bottom-4 ${b.size} rounded-full opacity-80`}
                      style={{
                        left: b.left,
                        backgroundColor: b.color,
                        animationDelay: `${Number.parseFloat(b.delay) + cardIdx * 0.35}s`,
                        animationDuration: b.dur,
                      }}
                    />
                  ))}
                </div>

                <div>
                  <div
                    className={`relative w-full overflow-hidden rounded-lg sm:rounded-xl border border-emerald-950/10 bg-emerald-950/[0.04] mb-2 ${
                      isSingleGift ? "h-36 sm:h-44" : "h-28 sm:h-36"
                    }`}
                  >
                    {/* Festoon Jori Bulbs Strip */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-around bg-black/25 px-1.5 py-1 backdrop-blur-[1px]"
                    >
                      {FEST_BULBS.slice(0, 6).map((color, lIdx) => (
                        <span
                          key={lIdx}
                          className="gift-bulb h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: color,
                            boxShadow: `0 0 7px ${color}`,
                            animationDelay: `${(lIdx + cardIdx) * 0.18}s`,
                          }}
                        />
                      ))}
                    </div>

                    <span className="absolute left-1.5 top-4 z-10 rounded-full border border-amber-400/60 bg-emerald-950 px-2 py-0.5 text-[9px] font-extrabold text-amber-300 shadow-sm">
                      {item.badge || "Gift Ready"}
                    </span>

                    {/* Jori Sparkles */}
                    <span
                      aria-hidden="true"
                      className="gift-jori-spark pointer-events-none absolute right-2 top-5 z-10 text-xs"
                      style={{ animationDelay: `${cardIdx * 0.25}s` }}
                    >
                      ✨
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

                  <h3 className="font-bold text-xs sm:text-sm text-emerald-950 line-clamp-1">
                    {item.name}
                  </h3>

                  {item.description && (
                    <p className="mt-0.5 text-[10px] sm:text-xs text-slate-500 line-clamp-1">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
                    <span className="text-sm sm:text-base font-black text-emerald-950">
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
                  onClick={(e) => handleAddGift(item, e)}
                  className="mt-2 w-full rounded-lg sm:rounded-xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 py-1.5 px-2.5 text-[11px] sm:text-xs font-extrabold text-amber-300 border border-amber-400/40 transition-all hover:from-amber-400 hover:to-amber-300 hover:text-emerald-950 disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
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

        {/* Far Right Panel (only when 1 gift so no empty gap remains) */}
        {isSingleGift && featuredGift && (
          <div className="lg:col-span-3 rounded-xl sm:rounded-2xl border border-amber-400/40 bg-gradient-to-b from-amber-50/90 to-white p-3 sm:p-4 shadow-sm flex flex-col justify-between gap-2.5">
            <div className="space-y-2">
              <span className="inline-flex rounded-full bg-emerald-950 px-2 py-0.5 text-[9px] font-extrabold text-amber-300">
                Gift Perks
              </span>
              <h3 className="text-xs sm:text-sm font-black text-emerald-950 leading-snug">
                কেন WafiRan গিফট বক্স নেবেন?
              </h3>
              <ul className="space-y-1.5 text-[11px] text-slate-700 font-medium">
                <li className="rounded-lg bg-white border border-emerald-950/10 px-2.5 py-1.5">
                  🎁 প্রিমিয়াম র‍্যাপিং ও রিবন প্যাকিং
                </li>
                <li className="rounded-lg bg-white border border-emerald-950/10 px-2.5 py-1.5">
                  💌 কাস্টম উইশ কার্ড যুক্ত করার সুবিধা
                </li>
                <li className="rounded-lg bg-white border border-emerald-950/10 px-2.5 py-1.5">
                  🚚 সারাদেশে নিরাপদ হোম ডেলিভারি
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setCollectionOpen(true)}
              className="w-full rounded-lg border border-emerald-950/20 bg-emerald-950 py-1.5 text-[11px] font-extrabold text-amber-300 hover:bg-emerald-900 transition cursor-pointer"
            >
              সব গিফট দেখুন
            </button>
          </div>
        )}
      </div>

      {/* Single Gift Details Modal */}
      {selectedGift && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setSelectedGift(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-amber-400/50 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 sm:h-64 w-full bg-emerald-950/5">
              <span className="absolute left-3 top-3 z-10 rounded-full border border-amber-400/60 bg-emerald-950 px-3 py-1 text-[11px] font-extrabold text-amber-300">
                {selectedGift.badge || "Gift Ready"}
              </span>
              <button
                type="button"
                onClick={() => setSelectedGift(null)}
                aria-label="বন্ধ করুন"
                className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-950/85 text-sm font-black text-white hover:bg-red-600 transition cursor-pointer"
              >
                ✕
              </button>
              <img
                src={selectedGift.image || "/logo.png"}
                alt={selectedGift.name}
                className="h-full w-full object-cover object-top"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/logo.png";
                }}
              />
            </div>

            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg sm:text-xl font-black text-emerald-950">
                  {selectedGift.name}
                </h3>
                <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-950/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                  {selectedGift.stock > 0
                    ? `Stock: ${selectedGift.stock}`
                    : "Out of Stock"}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {selectedGift.description ||
                  "প্রিয়জনের জন্য সুন্দরভাবে সাজানো স্পেশাল গিফট বক্স।"}
              </p>

              <div className="flex items-baseline gap-2 pt-1">
                <span className="text-xl font-black text-emerald-950">
                  ৳
                  {(selectedGift.discountPrice &&
                  selectedGift.discountPrice < selectedGift.price
                    ? selectedGift.discountPrice
                    : selectedGift.price
                  ).toLocaleString()}
                </span>
                {selectedGift.discountPrice &&
                  selectedGift.discountPrice < selectedGift.price && (
                    <span className="text-sm text-slate-400 line-through">
                      ৳{selectedGift.price.toLocaleString()}
                    </span>
                  )}
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={selectedGift.stock <= 0}
                  onClick={(e) => handleAddGift(selectedGift, e)}
                  className="flex-1 rounded-xl bg-emerald-950 py-2.5 text-sm font-black text-amber-300 border border-amber-400/40 hover:bg-amber-400 hover:text-emerald-950 disabled:bg-slate-300 disabled:text-slate-600 transition cursor-pointer"
                >
                  {selectedGift.stock <= 0
                    ? "Out of Stock"
                    : addedId === selectedGift.id
                    ? "Added ✓"
                    : "Add Gift to Bag"}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedGift(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  বন্ধ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Gift Collection Modal (on left card click) */}
      {collectionOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setCollectionOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl border border-amber-400/50 bg-white p-4 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-emerald-950">
                  {config.title}
                </h3>
                <p className="text-xs text-slate-500">{config.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setCollectionOpen(false)}
                className="rounded-xl bg-emerald-950 px-3 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-red-600 hover:text-white transition cursor-pointer"
              >
                ✕ বন্ধ
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
              {gifts.map((item) => {
                const hasDiscount =
                  item.discountPrice !== undefined &&
                  item.discountPrice > 0 &&
                  item.discountPrice < item.price;
                const displayPrice = hasDiscount
                  ? item.discountPrice!
                  : item.price;

                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setCollectionOpen(false);
                      setSelectedGift(item);
                    }}
                    className="rounded-xl border border-emerald-950/15 p-3 hover:border-amber-400 transition cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <img
                        src={item.image || "/logo.png"}
                        alt={item.name}
                        className="h-36 sm:h-40 w-full rounded-lg object-cover object-top mb-2.5"
                      />
                      <h4 className="text-sm font-extrabold text-emerald-950">
                        {item.name}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                        {item.description || "স্পেশাল গিফট বক্স"}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-sm font-black text-emerald-950">
                        ৳{displayPrice.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        disabled={item.stock <= 0}
                        onClick={(e) => handleAddGift(item, e)}
                        className="rounded-lg bg-emerald-950 px-3 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer"
                      >
                        {addedId === item.id ? "Added ✓" : "Add Gift"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}