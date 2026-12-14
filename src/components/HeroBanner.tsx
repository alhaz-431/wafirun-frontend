"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { BannerItem } from "@/types";

export default function HeroBanner() {
  const [banner, setBanner] = useState<BannerItem | null>(null);

  useEffect(() => {
    api
      .getBanners()
      .then((res) => {
        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.banners || [];
        const active = list.find((b: BannerItem) => b.isActive !== false);
        if (active) setBanner(active);
      })
      .catch(() => {
        // fallback to default local banner
      });
  }, []);

  const imageSrc = banner?.image || "/hero-banner.png";

  return (
    <section className="mx-auto max-w-7xl px-4 pt-5">
      <div className="relative overflow-hidden rounded-2xl border bg-emerald-950 text-white shadow-sm">
        <img
          src={imageSrc}
          alt={banner?.title || "Wafi Ran Banner"}
          className="h-44 sm:h-64 w-full object-cover opacity-80"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
        <div className="relative sm:absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-emerald-950/90 via-emerald-950/60 to-transparent p-6 sm:p-10">
          <span className="inline-block w-fit rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-bold text-amber-300 mb-2">
            Wafi Ran Official Store
          </span>
          <h1 className="text-xl sm:text-3xl font-extrabold max-w-xl leading-snug">
            {banner?.title || "সাশ্রয়ী দামে বিশ্বস্ত পণ্য, দ্রুত হোম ডেলিভারি"}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-emerald-100 max-w-lg">
            ক্যাশ অন ডেলিভারিতে সহজ অর্ডার ও নির্ভরযোগ্য কাস্টমার সাপোর্ট।
          </p>
        </div>
      </div>
    </section>
  );
}