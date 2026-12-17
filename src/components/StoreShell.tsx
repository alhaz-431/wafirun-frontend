"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import FloatingSupport from "@/components/FloatingSupport";
import PwaInstallButton from "@/components/PwaInstallButton";

function SiteNavbarInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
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

  const urlSearch = searchParams?.get("search") || "";
  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setSearchQuery(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  function handleSearchChange(val: string) {
    setSearchQuery(val);
    const trimmed = val.trim();
    if (!trimmed) {
      if (pathname === "/") {
        router.replace("/", { scroll: false });
      }
      return;
    }
    router.replace(`/?search=${encodeURIComponent(trimmed)}`, { scroll: false });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      router.push("/#products");
      return;
    }
    router.push(`/?search=${encodeURIComponent(q)}#products`);
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full overflow-x-clip border-b border-amber-400/25 bg-emerald-950 text-white shadow-sm">
        {/* Top Announcement Bar */}
        <div className="border-b border-white/10 bg-emerald-900/80 text-[10px] sm:text-[11px] py-1.5 px-3 sm:px-6">
          <div className="mx-auto max-w-7xl flex items-center justify-between gap-2">
            <span className="truncate text-emerald-100 font-medium">
              ✦ WafiRan — ময়মনসিংহ ও সারাদেশে ক্যাশ অন ডেলিভারি
            </span>
            <span className="text-amber-300 font-bold shrink-0">
              ময়মনসিংহের ভেতরে ৳60 • ময়মনসিংহের বাইরে ৳120
            </span>
          </div>
        </div>

        {/* Main Navigation */}
        <div className="mx-auto max-w-7xl px-3 sm:px-6 py-2.5 flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-4">
          {/* Top Row on Mobile: Logo + Bag + Hamburger Button */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <img
                src="/logo.png"
                alt="Wafi Ran"
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/35 shrink-0"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <div className="leading-tight">
                <span className="block text-sm sm:text-lg font-black tracking-wide text-white">
                  <i>WafiRan</i>
                </span>
                <span className="block text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  Mymensingh Store
                </span>
              </div>
            </Link>

            {/* Mobile Right Controls: Bag + Hamburger */}
            <div className="flex items-center gap-2 shrink-0 md:hidden">
              <Link
                href="/checkout"
                className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-2.5 py-1.5 text-[11px] font-black text-emerald-950 hover:bg-amber-300 transition whitespace-nowrap"
              >
                <span>Cart</span>
                <span className="rounded-full bg-emerald-950 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                  {cartCount}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="মেনু খুলুন"
                aria-expanded={mobileMenuOpen}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/45 bg-emerald-900 text-amber-300 hover:bg-emerald-800 transition"
              >
                {mobileMenuOpen ? (
                  <span className="text-sm font-black">✕</span>
                ) : (
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Search Input */}
          <form
            onSubmit={handleSearchSubmit}
            className="w-full min-w-0 md:flex-1 md:max-w-md"
          >
            <div className="flex items-center rounded-xl border border-white/15 bg-white px-3 py-1.5 text-slate-900 shadow-2xs">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="পণ্য খুঁজুন..."
                className="w-full min-w-0 bg-transparent text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="ml-1.5 shrink-0 text-xs font-bold text-slate-400 hover:text-slate-700"
                  aria-label="সার্চ ক্লিয়ার করুন"
                >
                  ✕
                </button>
              ) : (
                <button
                  type="submit"
                  className="ml-1.5 shrink-0 text-xs font-bold text-emerald-800 hover:text-emerald-950"
                  aria-label="খুঁজুন"
                >
                  🔍
                </button>
              )}
            </div>
          </form>

          {/* Desktop Links + Bag */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <nav className="hidden lg:flex items-center gap-4 text-xs font-bold text-emerald-100 mr-1">
              <Link href="/" className="hover:text-amber-300 transition">
                হোম
              </Link>
              <Link href="/#products" className="hover:text-amber-300 transition">
                কালেকশন
              </Link>
              <Link href="/orders" className="hover:text-amber-300 transition">
                আমার অর্ডার
              </Link>
            </nav>

            <Link
              href="/checkout"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
            >
              <span>Cart</span>
              <span className="rounded-full bg-emerald-950 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Hamburger Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed right-0 top-0 bottom-0 z-10 w-72 max-w-[82vw] bg-emerald-950 text-white border-l border-amber-400/35 shadow-2xl flex flex-col justify-between p-5">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div>
                  <p className="text-base font-black text-white">WafiRan</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Mymensingh Store
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="মেনু বন্ধ করুন"
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-amber-300 hover:bg-white/10"
                >
                  ✕
                </button>
              </div>

              <nav className="flex flex-col space-y-1.5 text-sm font-bold">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-emerald-100 hover:bg-emerald-900 hover:text-amber-300 transition"
                >
                  হোম
                </Link>
                <Link
                  href="/#products"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-emerald-100 hover:bg-emerald-900 hover:text-amber-300 transition"
                >
                  কালেকশন
                </Link>
                <Link
                  href="/orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-emerald-100 hover:bg-emerald-900 hover:text-amber-300 transition"
                >
                  আমার অর্ডার
                </Link>
                <Link
                  href="/checkout"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-emerald-100 hover:bg-emerald-900 hover:text-amber-300 transition"
                >
                  <span>Cart And Chekcout</span>
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-emerald-950">
                    {cartCount}
                  </span>
                </Link>
              </nav>
            </div>

            <div className="border-t border-white/10 pt-4">
              <div className="rounded-xl bg-emerald-900/70 px-3 py-2 text-[11px] text-emerald-100/90">
                ময়মনসিংহের ভেতরে ৳60 • ময়মনসিংহের বাইরে ৳120 • COD
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

export function SiteNavbar() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-40 h-16 bg-emerald-950 border-b border-amber-400/25" />
      }
    >
      <SiteNavbarInner />
    </Suspense>
  );
}

function FiveFingerOrderGuideStrip() {
  return (
    <div className="mx-auto max-w-5xl px-1.5 sm:px-6 pt-0 pb-0 mt-0 mb-0 leading-none">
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

      <div className="flex items-end justify-center gap-1.5 sm:gap-6 pt-0 pb-0 mt-0 mb-0 leading-none">
        {/* বাম পাশের ব্যাজ (মোবাইল ও ডেস্কটপ উভয় ভিউতে পাশে খালি জায়গা ভরাতে) */}
        <div className="flex flex-col items-end justify-end pb-1 sm:pb-2 text-right min-w-0 flex-1 sm:flex-initial">
          <div className="w-full sm:w-auto rounded-lg sm:rounded-xl border border-amber-400/45 bg-emerald-950 px-2 py-1.5 sm:px-3.5 sm:py-2 text-emerald-100 shadow-sm">
            <p className="text-[9px] sm:text-[11px] font-black text-amber-300 leading-tight truncate">
              ✦ ৫ আঙুলে অর্ডার
            </p>
            <p className="mt-0.5 text-[8px] sm:text-[10px] text-emerald-100/85 leading-tight truncate">
              COD • হাতে পেয়ে পেমেন্ট
            </p>
          </div>
        </div>

        {/* মাঝখানের একমাত্র গাইড ছবি */}
        <img
          src="/order-guide.png"
          alt="৫ আঙুলে নিয়ম — সহজে অর্ডার করুন"
          className="guide-float block h-auto w-[142px] xs:w-[155px] sm:w-[235px] object-contain align-bottom shrink-0 pt-0 pb-0 mt-0 mb-0"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />

        {/* ডান পাশের ব্যাজ */}
        <div className="flex flex-col items-start justify-end pb-1 sm:pb-2 text-left min-w-0 flex-1 sm:flex-initial">
          <div className="w-full sm:w-auto rounded-lg sm:rounded-xl border border-amber-400/45 bg-emerald-950 px-2 py-1.5 sm:px-3.5 sm:py-2 text-emerald-100 shadow-sm">
            <p className="text-[9px] sm:text-[11px] font-black text-amber-300 leading-tight truncate">
              🚚 দ্রুত ডেলিভারি
            </p>
            <p className="mt-0.5 text-[8px] sm:text-[10px] text-emerald-100/85 leading-tight truncate">
              ময়মনসিংহ ৳60 • বাইরে ৳120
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
                  Mymensingh • Style & Trust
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
              ✦ Mymensingh Trusted Store
            </span>
          </div>
        </div>

        <div className="border-t border-white/10 bg-black/25 pt-4 pb-24 md:pb-4 px-4 sm:px-6 text-[11px] text-emerald-200/80">
          <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>
              © {year} WafiRan. All rights reserved.{" "}
              <i className="gap-3 text-center">
                <b>Made By Alfa-Z</b>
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

function StoreChromeInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const isHomeRoute = pathname === "/";

  if (isAdminRoute) {
    return (
      <>
        <div className="flex-1">{children}</div>
        <div className="mb-16 md:mb-0">
          <FloatingSupport />
        </div>
      </>
    );
  }

  return (
    <>
      <SiteNavbar />
      <main className="flex-1 min-w-0 overflow-x-clip">{children}</main>
      <SiteFooter showGuide={isHomeRoute} />
      <div className="mb-16 md:mb-0">
        <FloatingSupport />
      </div>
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