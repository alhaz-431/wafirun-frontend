"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import FloatingSupport from "@/components/FloatingSupport";

export function SiteNavbar() {
  const store = useStore() as any;
  const cartItems = Array.isArray(store?.cart)
    ? store.cart
    : Array.isArray(store?.items)
    ? store.items
    : [];

  const cartCount = useMemo(() => {
    return cartItems.reduce(
      (sum: number, item: any) =>
        sum + (Number(item?.quantity ?? item?.qty ?? 1) || 1),
      0
    );
  }, [cartItems]);

  return (
    <header className="sticky top-0 z-40 border-b border-amber-400/20 bg-emerald-950 text-white shadow-sm">
      {/* Top Announcement Bar */}
      <div className="border-b border-white/10 bg-emerald-900/75 text-[11px] py-1.5 px-3 sm:px-6">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-2">
          <span className="truncate text-emerald-100 font-medium">
            ✦ Wafi Ran — প্রিমিয়াম লাইফস্টাইল ও ফ্যাশন কালেকশন • সারাদেশে ক্যাশ অন ডেলিভারি
          </span>
          <span className="hidden sm:inline text-amber-300 font-bold shrink-0">
            ঢাকা ৳60 • ঢাকার বাইরে ৳120
          </span>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="mx-auto max-w-7xl px-3 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/logo.png"
            alt="Wafi Ran"
            className="h-9 w-9 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/35"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          <div className="leading-tight">
            <span className="block text-base sm:text-lg font-black tracking-wide text-white">
              WAFI RAN
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-widest text-amber-300">
              Official Store
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-emerald-100">
          <Link href="/" className="hover:text-amber-300 transition">
            হোম
          </Link>
          <Link href="/#products" className="hover:text-amber-300 transition">
            কালেকশন
          </Link>
          <Link href="/orders" className="hover:text-amber-300 transition">
            আমার অর্ডার
          </Link>
          <Link href="/checkout" className="hover:text-amber-300 transition">
            চেকআউট
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/checkout"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition shadow-2xs"
          >
            <span>🛒 ব্যাগ</span>
            <span className="rounded-full bg-emerald-950 px-2 py-0.5 text-[11px] font-extrabold text-amber-300">
              {cartCount}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const [year, setYear] = useState<number>(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="mt-14 bg-gradient-to-b from-emerald-950 via-emerald-950 to-slate-950 text-emerald-100 border-t-2 border-amber-400/65">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-11 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        {/* Brand Overview */}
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
                WAFI RAN
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-widest text-amber-300">
                Style & Trust
              </span>
            </div>
          </div>
          <p className="text-emerald-100/80 leading-relaxed">
            আপনার প্রতিদিনের স্টাইল ও পছন্দের প্রোডাক্টের নির্ভরযোগ্য ঠিকানা। মানসম্মত ফ্যাব্রিক, স্বচ্ছ মূল্য এবং দ্রুত ডেলিভারি আমাদের প্রধান অঙ্গীকার।
          </p>
        </div>

        {/* Quick Links */}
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
                ব্যাগ ও চেকআউট
              </Link>
            </li>
          </ul>
        </div>

        {/* Delivery & Payment */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
            ডেলিভারি ও পেমেন্ট
          </h3>
          <ul className="space-y-2 text-emerald-100/85">
            <li>ঢাকার ভেতরে ডেলিভারি: ৳60</li>
            <li>ঢাকার বাইরে ডেলিভারি: ৳120</li>
            <li>ক্যাশ অন ডেলিভারি সুবিধা</li>
            <li>সাধারণত ২–৪ কর্মদিবসে ডেলিভারি</li>
          </ul>
        </div>

        {/* Quality & Support */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
            কাস্টমার কেয়ার
          </h3>
          <p className="text-emerald-100/85 leading-relaxed">
            অর্ডার, সাইজ বা ডেলিভারি সংক্রান্ত যেকোনো সহায়তায় নিচের সাপোর্ট বাটন অথবা অর্ডার পেজ ব্যবহার করুন।
          </p>
          <span className="inline-block rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-[11px] font-bold text-amber-200">
            ✦ Premium Quality Guaranteed
          </span>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/25 py-4 px-4 text-center text-[11px] text-emerald-200/75">
        © {year} Wafi Ran. All rights reserved.
      </div>
    </footer>
  );
}

function StoreChromeInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <>
        <div className="flex-1">{children}</div>
        <FloatingSupport />
      </>
    );
  }

  return (
    <>
      <SiteNavbar />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <FloatingSupport />
    </>
  );
}

export function StoreChrome({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex-1">{children}</div>}>
      <StoreChromeInner>{children}</StoreChromeInner>
    </Suspense>
  );
}