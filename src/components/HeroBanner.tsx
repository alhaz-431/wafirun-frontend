"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

interface BannerSlide {
  id: string;
  image: string;
  title: string;
  subtitle: string;
  badge: string;
  ctaText: string;
  ctaHref: string;
}

const FALLBACK_BANNERS: BannerSlide[] = [
  {
    id: "default-1",
    image: "/banner.png",
    title: "Wafi Ran Signature Collection",
    subtitle:
      "প্রিমিয়াম কোয়ালিটি, আধুনিক স্টাইল এবং সারাদেশে দ্রুত ক্যাশ অন ডেলিভারি সুবিধা।",
    badge: "✦ New Arrival",
    ctaText: "কালেকশন দেখুন →",
    ctaHref: "/#products",
  },
  {
    id: "default-2",
    image: "/logo.png",
    title: "Exclusive Lifestyle & Fashion",
    subtitle:
      "ঢাকার ভেতরে ৳60 ও ঢাকার বাইরে ৳120 ডেলিভারি চার্জে পছন্দের পণ্য হাতে পান সহজেই।",
    badge: "✦ Premium Quality",
    ctaText: "এখনই শপ করুন →",
    ctaHref: "/#products",
  },
];

function extractBanners(res: any): any[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.banners)) return res.data.banners;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.banners)) return res.banners;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

export default function BannerSlider() {
  const [slides, setSlides] = useState<BannerSlide[]>(FALLBACK_BANNERS);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let activeMounted = true;
    const apiAny = api as any;

    const fetcher =
      typeof apiAny.getBanners === "function"
        ? apiAny.getBanners()
        : typeof apiAny.getBanner === "function"
        ? apiAny.getBanner()
        : Promise.resolve(null);

    Promise.resolve(fetcher)
      .then((res: any) => {
        if (!activeMounted) return;
        const rawList = extractBanners(res).filter(
          (b: any) => b && b.isActive !== false
        );

        const mapped: BannerSlide[] = rawList
          .map((b: any, idx: number) => {
            const img =
              b?.image || b?.imageUrl || b?.bannerUrl || b?.url || "";
            if (!img || !String(img).trim()) return null;

            return {
              id: String(b?.id ?? b?._id ?? idx),
              image: String(img).trim(),
              title:
                String(b?.title || b?.heading || "").trim() ||
                "Wafi Ran Exclusive Collection",
              subtitle:
                String(b?.subtitle || b?.description || "").trim() ||
                "প্রিমিয়াম কালেকশন ও সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা।",
              badge: String(b?.badge || b?.tag || "✦ Wafi Ran").trim(),
              ctaText: String(b?.ctaText || b?.buttonText || "এখনই দেখুন →").trim(),
              ctaHref: String(b?.ctaHref || b?.link || "/#products").trim(),
            };
          })
          .filter(Boolean) as BannerSlide[];

        if (mapped.length > 0) {
          setSlides(mapped);
          setActiveIndex(0);
        }
      })
      .catch(() => {
        // keep fallback slides
      });

    return () => {
      activeMounted = false;
    };
  }, []);

  const totalSlides = slides.length;

  useEffect(() => {
    if (paused || totalSlides <= 1) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [paused, totalSlides]);

  const currentSlide = useMemo(() => {
    return slides[activeIndex] || slides[0] || FALLBACK_BANNERS[0];
  }, [slides, activeIndex]);

  function handlePrev() {
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }

  function handleNext() {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }

  return (
    <section
      aria-label="প্রোমোশনাল ব্যানার"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="mx-auto max-w-7xl px-3 sm:px-6 pt-4 sm:pt-6"
    >
      <div className="group relative h-[240px] sm:h-[360px] md:h-[440px] lg:h-[520px] w-full overflow-hidden rounded-3xl border-2 border-amber-400/35 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-950 shadow-lg">
        {/* Slides Track */}
        <div
          className="flex h-full w-full transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide, idx) => (
            <div
              key={slide.id || idx}
              className="relative h-full w-full shrink-0 overflow-hidden"
            >
              <img
                src={slide.image}
                alt={slide.title}
                className="h-full w-full object-cover object-center transition-transform duration-1000 group-hover:scale-[1.02]"
                onError={(e) => {
                  const target = e.currentTarget as HTMLImageElement;
                  if (!target.dataset.fallbackApplied) {
                    target.dataset.fallbackApplied = "1";
                    target.src = "/logo.png";
                  }
                }}
              />

              {/* Emerald + Gold Gradient Overlay so text & brand colors pop */}
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-emerald-950/60 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/85 via-transparent to-black/20" />

              {/* Content Overlay */}
              <div className="relative z-10 flex h-full max-w-2xl flex-col justify-center px-5 sm:px-10 md:px-12 text-white space-y-2.5 sm:space-y-4">
                <span className="inline-flex w-fit items-center rounded-full border border-amber-400/45 bg-emerald-950/80 px-3 py-1 text-[10px] sm:text-xs font-extrabold text-amber-300 shadow-2xs">
                  {slide.badge}
                </span>

                <h2 className="text-lg sm:text-3xl md:text-4xl lg:text-5xl font-black leading-tight tracking-tight text-white drop-shadow-xs">
                  {slide.title}
                </h2>

                <p className="line-clamp-2 sm:line-clamp-3 max-w-xl text-xs sm:text-sm md:text-base text-emerald-100/95 leading-relaxed">
                  {slide.subtitle}
                </p>

                <div className="pt-1 sm:pt-2">
                  <Link
                    href={slide.ctaHref}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-black text-emerald-950 shadow-md hover:bg-amber-300 transition"
                  >
                    {slide.ctaText}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Left / Right Arrows */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="আগের ব্যানার"
              className="absolute left-3 top-1/2 z-20 -translate-y-1/2 flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-amber-400/35 bg-emerald-950/75 text-amber-300 backdrop-blur-xs hover:bg-emerald-950 transition"
            >
              ‹
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="পরের ব্যানার"
              className="absolute right-3 top-1/2 z-20 -translate-y-1/2 flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-amber-400/35 bg-emerald-950/75 text-amber-300 backdrop-blur-xs hover:bg-emerald-950 transition"
            >
              ›
            </button>
          </>
        )}

        {/* Bottom Gold/Emerald Dots */}
        {totalSlides > 1 && (
          <div className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-emerald-950/70 px-3 py-1.5 border border-amber-400/25 backdrop-blur-xs">
            {slides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id || idx}
                  type="button"
                  aria-label={`ব্যানার ${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    isActive
                      ? "w-6 bg-amber-400"
                      : "w-2 bg-emerald-200/50 hover:bg-emerald-200/80"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Subtle caption indicator on mobile/desktop */}
      <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-emerald-950/70 font-semibold">
        <span className="truncate">{currentSlide.title}</span>
        {totalSlides > 1 && (
          <span className="shrink-0 text-amber-700 font-bold">
            {activeIndex + 1} / {totalSlides}
          </span>
        )}
      </div>
    </section>
  );
}