"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import PwaInstallButton from "@/components/PwaInstallButton";

function FiveFingerOrderGuideStrip() {
  return (
    <div className="mx-auto max-w-5xl px-2 sm:px-6 -mt-4 sm:-mt-6 pt-0 pb-0 mb-0 leading-none relative z-10">
      <style jsx>{`
        @keyframes guideFloat {
          0%,
          100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-4px);
          }
        }
        .guide-float {
          animation: guideFloat 3s ease-in-out infinite;
        }
      `}</style>

      <div className="flex items-end justify-center gap-2 sm:gap-6 pt-0 pb-0 mt-0 mb-0 leading-none">
        {/* বাম পাশের বড় ব্যাজ কার্ড */}
        <div className="flex flex-col items-end justify-end pb-1 sm:pb-2 text-right flex-1 sm:flex-initial min-w-0">
          <div className="w-full sm:w-auto rounded-xl border border-amber-400/50 bg-emerald-950 px-2.5 py-2 sm:px-4 sm:py-2.5 text-emerald-100 shadow-md">
            <p className="text-[10.5px] sm:text-xs font-black text-amber-300 leading-tight">
              ✦ ক্যাশ অন ডেলিভারি
            </p>
            <p className="mt-1 text-[9.5px] sm:text-[11px] text-emerald-100/90 leading-snug">
              পণ্য হাতে পেয়ে টাকা দিন
            </p>
          </div>
        </div>

        {/* মাঝখানের একমাত্র গাইড ছবি */}
        <img
          src="/order-guide.png"
          alt="৫ আঙুলে নিয়ম — সহজে অর্ডার করুন"
          className="guide-float block h-auto w-[138px] sm:w-[225px] object-contain align-bottom shrink-0 pt-0 pb-0 mt-0 mb-0"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />

        {/* ডান পাশের বড় ব্যাজ কার্ড */}
        <div className="flex flex-col items-start justify-end pb-1 sm:pb-2 text-left flex-1 sm:flex-initial min-w-0">
          <div className="w-full sm:w-auto rounded-xl border border-amber-400/50 bg-emerald-950 px-2.5 py-2 sm:px-4 sm:py-2.5 text-emerald-100 shadow-md">
            <p className="text-[10.5px] sm:text-xs font-black text-amber-300 leading-tight">
              🚚 দ্রুত ডেলিভারি
            </p>
            <p className="mt-1 text-[9.5px] sm:text-[11px] text-emerald-100/90 leading-snug">
              ময়মনসিংহ ৳60 • বাইরে ৳120
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SiteFooter({ showGuide = false }: { showGuide?: boolean }) {
  const [year, setYear] = useState<number>(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <div className="mt-0 pt-0 mb-0 pb-0 leading-none">
      {showGuide && <FiveFingerOrderGuideStrip />}

      <footer className="mt-0 pt-0 leading-normal bg-gradient-to-b from-emerald-950 via-emerald-950 to-slate-950 text-emerald-100 border-t-2 border-amber-400/65">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-11 grid grid-cols-1 gap-6 sm:gap-8 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="Wafi Ran"
                className="h-10 w-10 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/35"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <div>
                <span className="block text-base font-black tracking-wide text-white">
                  WafiRan
                </span>
                <span className="block text-[10px] font-bold uppercase tracking-widest text-amber-300">
                 Shop Smart - Live better
                </span>
              </div>
            </div>
            <p className="text-emerald-100/80 leading-relaxed">
              ময়মনসিংহকে কেন্দ্র করে গড়ে ওঠা আপনার প্রতিদিনের স্টাইল ও পছন্দের প্রোডাক্টের নির্ভরযোগ্য ঠিকানা। মানসম্মত ফ্যাব্রিক, স্বচ্ছ মূল্য এবং দ্রুত ডেলিভারি আমাদের প্রধান অঙ্গীকার।
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              কুইক লিংকস
            </h3>
            <ul className="space-y-2 text-emerald-100/85">
              <li>
                <Link href="/" className="hover:text-amber-300 transition">
                  হোম পেজ
                </Link>
              </li>
              <li>
                <Link href="/#products" className="hover:text-amber-300 transition">
                  সব প্রোডাক্ট
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-amber-300 transition">
                  আমার অর্ডার
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-amber-300 transition">
                  Cart ও চেকআউট
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              ডেলিভারি ও পেমেন্ট
            </h3>
            <ul className="space-y-2 text-emerald-100/85">
              <li>ময়মনসিংহের ভেতরে ডেলিভারি: ৳60</li>
              <li>ময়মনসিংহের বাইরে ডেলিভারি: ৳120</li>
              <li>ক্যাশ অন ডেলিভারি সুবিধা</li>
              <li>সাধারণত ২–৪ কর্মদিবসে ডেলিভারি</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              কাস্টমার কেয়ার
            </h3>
            <p className="text-emerald-100/85 leading-relaxed">
              অর্ডার, সাইজ বা ডেলিভারি সংক্রান্ত যেকোনো সহায়তায় নিচের সাপোর্ট বাটন অথবা অর্ডার পেজ ব্যবহার করুন।
            </p>
            <span className="inline-block rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-[11px] font-bold text-amber-200">
              ✦Shop Smart - Live better
            </span>
          </div>
        </div>

        <div className="border-t border-white/10 bg-black/25 pt-3 pb-16 md:pb-3 px-4 sm:px-6 text-[11px] text-emerald-200/80">
          <div className="mx-auto max-w-7xl flex flex-col-reverse sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
            <span>
              © {year} WafiRan. All rights reserved.{" "}
              <i className="gap-3 text-center">
                <b>Made By Mohammad Alfa-Z</b>
              </i>
            </span>

            <div className="flex items-center gap-2">
              <PwaInstallButton />
              <Link
                href="/login"
                className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition"
              >
                <span>🔒</span>
                <span>Admin</span>
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default SiteFooter;