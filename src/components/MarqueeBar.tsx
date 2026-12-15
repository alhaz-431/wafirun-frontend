"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { MarqueeItem } from "@/types";

export default function MarqueeBar() {
  const [items, setItems] = useState<MarqueeItem[]>([]);

  useEffect(() => {
    let activeMounted = true;

    api
      .getMarquee()
      .then((res: any) => {
        if (!activeMounted) return;

        const rawList = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.marquees)
          ? res.data.marquees
          : Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.marquees)
          ? res.marquees
          : [];

        const activeItems = rawList.filter(
          (m: MarqueeItem) => m && m.isActive !== false && String(m.text || "").trim()
        );

        setItems(activeItems);
      })
      .catch(() => {
        if (activeMounted) setItems([]);
      });

    return () => {
      activeMounted = false;
    };
  }, []);

  const text =
    items.length > 0
      ? items.map((m) => String(m.text).trim()).join("   ✦   ")
      : "Wafi Ran — প্রিমিয়াম কালেকশন ও সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা • ঢাকা ৳60 • ঢাকার বাইরে ৳120";

  return (
    <div className="relative overflow-hidden border-b border-amber-400/25 bg-emerald-950 text-emerald-50 py-2">
      <style jsx>{`
        @keyframes wafiranMarquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .wafiran-marquee-track {
          display: flex;
          width: max-content;
          animation: wafiranMarquee 22s linear infinite;
        }
        .wafiran-marquee-track:hover {
          animation-play-state: paused;
        }
      `}</style>

      <div className="wafiran-marquee-track items-center text-xs font-semibold tracking-wide">
        <span className="px-8 whitespace-nowrap">
          <span className="text-amber-300 mr-1.5">📢</span>
          {text}
        </span>
        <span aria-hidden="true" className="px-8 whitespace-nowrap">
          <span className="text-amber-300 mr-1.5">📢</span>
          {text}
        </span>
      </div>
    </div>
  );
}