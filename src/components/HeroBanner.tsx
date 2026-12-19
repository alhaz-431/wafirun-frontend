"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

interface BannerSlide {
  id: string;
  image: string;
  title: string;
  ctaText: string;
  ctaHref: string;
}

const FALLBACK_BANNERS: BannerSlide[] = [
  {
    id: "banner-1",
    image: "/banner.png",
    title: "WafiRan Storefront Shopping",
    ctaText: "কালেকশন দেখুন →",
    ctaHref: "/#products",
  },
  {
    id: "banner-2",
    image: "/banner-2.png",
    title: "WafiRan Shopping Couple",
    ctaText: "এখনই শপ করুন →",
    ctaHref: "/#products",
  },
  {
    id: "banner-3",
    image: "/banner-3.png",
    title: "WafiRan Gift & Rewards",
    ctaText: "প্রোডাক্ট দেখুন →",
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
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [paused, setPaused] = useState(false);
  const autoPlayTimerRef = useRef<NodeJS.Timeout | null>(null);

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
              title: String(b?.title || b?.heading || "WafiRan").trim(),
              ctaText: String(
                b?.ctaText || b?.buttonText || "কালেকশন দেখুন →"
              ).trim(),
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
        // Keep fallback banners
      });

    return () => {
      activeMounted = false;
    };
  }, []);

  const totalSlides = slides.length;

  const nextSlide = () => {
    if (isTransitioning || totalSlides <= 1) return;
    setIsTransitioning(true);
    setActiveIndex((prev) => (prev + 1) % totalSlides);
    setTimeout(() => setIsTransitioning(false), 700);
  };

  const prevSlide = () => {
    if (isTransitioning || totalSlides <= 1) return;
    setIsTransitioning(true);
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
    setTimeout(() => setIsTransitioning(false), 700);
  };

  useEffect(() => {
    if (paused || totalSlides <= 1) {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
      return;
    }

    autoPlayTimerRef.current = setInterval(nextSlide, 4000);

    return () => {
      if (autoPlayTimerRef.current) clearInterval(autoPlayTimerRef.current);
    };
  }, [paused, totalSlides, isTransitioning]);

  return (
    <section
      aria-label="প্রোমোশনাল ব্যানার"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="mx-auto max-w-7xl px-3 sm:px-6 pt-0.5 sm:pt-1"
    >
      <div className="group relative h-[210px] sm:h-[340px] md:h-[420px] lg:h-[480px] w-full overflow-hidden rounded-3xl border-2 border-amber-400/40 bg-emerald-950 shadow-md">
        {/* Slides Track */}
        <div className="relative h-full w-full">
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={slide.id || idx}
                className={`absolute inset-0 h-full w-full transform transition-all duration-700 ease-in-out ${
                  isActive
                    ? "opacity-100 translate-x-0 z-10"
                    : "opacity-0 pointer-events-none z-0"
                }`}
                style={{
                  willChange: "transform, opacity",
                }}
              >
                {/* Background Image */}
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="h-full w-full object-cover object-center"
                  loading={idx === 0 ? "eager" : "lazy"}
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    if (!target.dataset.fallbackApplied) {
                      target.dataset.fallbackApplied = "1";
                      target.src = "/logo.png";
                    }
                  }}
                />

                {/* Glassmorphic CTA Button overlay on bottom right */}
                <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 z-20">
                  <Link
                    href={slide.ctaHref}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 sm:px-6 py-2 sm:py-3 text-xs sm:text-sm font-black text-emerald-950 shadow-lg hover:bg-amber-300 active:scale-95 transition-all duration-200"
                  >
                    {slide.ctaText}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Left & Right Navigation Arrows */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              disabled={isTransitioning}
              aria-label="আগের ব্যানার"
              className="absolute left-3 sm:left-4 top-1/2 z-20 -translate-y-1/2 flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-amber-400/40 bg-emerald-950/70 text-amber-300 backdrop-blur-xs hover:bg-emerald-950 hover:scale-105 active:scale-95 transition-all duration-200"
            >
              ‹
            </button>

            <button
              type="button"
              onClick={nextSlide}
              disabled={isTransitioning}
              aria-label="পরের ব্যানার"
              className="absolute right-3 sm:right-4 top-1/2 z-20 -translate-y-1/2 flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-amber-400/40 bg-emerald-950/70 text-amber-300 backdrop-blur-xs hover:bg-emerald-950 hover:scale-105 active:scale-95 transition-all duration-200"
            >
              ›
            </button>
          </>
        )}

        {/* Bottom Pagination Indicators */}
        {totalSlides > 1 && (
          <div className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-emerald-950/65 px-3 py-1.5 border border-amber-400/25 backdrop-blur-xs">
            {slides.map((_, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`ব্যানার ${idx + 1}`}
                  onClick={() => {
                    if (isTransitioning) return;
                    setIsTransitioning(true);
                    setActiveIndex(idx);
                    setTimeout(() => setIsTransitioning(false), 700);
                  }}
                  className={`h-2 rounded-full transition-all duration-300 ${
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
    </section>
  );
}