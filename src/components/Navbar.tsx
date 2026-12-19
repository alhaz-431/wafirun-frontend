"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";

function CartIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="21" r="1.5" />
      <circle cx="20" cy="21" r="1.5" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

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

  const cartCount = useMemo(
    () =>
      cartItems.reduce(
        (sum: number, item: any) =>
          sum + (Number(item?.quantity ?? item?.qty ?? 1) || 1),
        0
      ),
    [cartItems]
  );

  const urlSearch = searchParams?.get("search") || "";
  const [searchQuery, setSearchQuery] = useState(urlSearch);
  const [searchOpen, setSearchOpen] = useState(Boolean(urlSearch));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSearchQuery(urlSearch);
    if (urlSearch) setSearchOpen(true);
  }, [urlSearch]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) {
      const t = setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => clearTimeout(t);
    }
  }, [searchOpen]);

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
    router.push(q ? `/?search=${encodeURIComponent(q)}#products` : "/#products");
  }

  function handleCloseSearch() {
    setSearchOpen(false);
    if (searchQuery) {
      setSearchQuery("");
      if (pathname === "/") {
        router.replace("/", { scroll: false });
      }
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 w-full overflow-x-clip border-b border-amber-400/25 bg-emerald-950 text-white shadow-sm">
        {/* Main Navigation */}
        <div className="mx-auto max-w-7xl px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <img
              src="/logo.png"
              alt="WafiRan"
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
               Shop Smart - Live better
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden lg:flex items-center gap-5 text-xs font-bold text-emerald-100">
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

          {/* Right Controls: Search Icon + Cart Icon + Mobile Hamburger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="পণ্য খুঁজুন"
              aria-expanded={searchOpen}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition cursor-pointer ${
                searchOpen
                  ? "border-amber-400 bg-amber-400 text-emerald-950"
                  : "border-amber-400/40 bg-emerald-900 text-amber-300 hover:bg-emerald-800"
              }`}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            <Link
              href="/checkout"
              aria-label="Cart"
              className="relative inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-400 px-3 text-emerald-950 hover:bg-amber-300 transition"
            >
              <CartIcon className="h-4 w-4" />
              <span className="rounded-full bg-emerald-950 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300 leading-none">
                {cartCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="মেনু খুলুন"
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/45 bg-emerald-900 text-amber-300 hover:bg-emerald-800 transition cursor-pointer"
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

        {/* Expandable Search Box (Opens when Search Icon is clicked) */}
        {searchOpen && (
          <div className="border-t border-white/10 bg-emerald-900/95 px-3 sm:px-6 py-2">
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-2xl items-center gap-2 rounded-xl border border-amber-400/40 bg-white px-3 py-1.5 text-slate-900 shadow-sm"
            >
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="পণ্য খুঁজুন..."
                className="w-full min-w-0 bg-transparent text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-emerald-950 px-2.5 py-1 text-[11px] font-extrabold text-amber-300 hover:bg-emerald-900 cursor-pointer shrink-0"
              >
                খুঁজুন
              </button>
              <button
                type="button"
                onClick={handleCloseSearch}
                aria-label="সার্চ বক্স বন্ধ করুন"
                className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
              >
                ✕
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Delivery Info Strip (Right below Navbar) */}
      <div className="w-full border-b border-emerald-950/10 bg-emerald-900/90 text-[10px] sm:text-[11px] py-1.5 px-3 sm:px-6 text-white">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
          <span className="truncate text-emerald-100 font-medium">
            ✦ WafiRan — ময়মনসিংহ ও সারাদেশে ক্যাশ অন ডেলিভারি
          </span>
          <span className="text-amber-300 font-bold shrink-0">
            ময়মনসিংহের ভেতরে ৳60 • ময়মনসিংহের বাইরে ৳120
          </span>
        </div>
      </div>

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
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-amber-300 hover:bg-white/10 cursor-pointer"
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
                  <span className="inline-flex items-center gap-2">
                    <CartIcon className="h-4 w-4 text-amber-300" />
                    <span>Cart And Checkout</span>
                  </span>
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

export default SiteNavbar;