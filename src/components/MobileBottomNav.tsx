"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { getToken } from "@/lib/api";

function MobileBottomNavContent() {
  const pathname = usePathname();
  const router = useRouter();
  const store = useStore() as any;

  const cartItems = Array.isArray(store?.cart)
    ? store.cart
    : Array.isArray(store?.items)
    ? store.items
    : [];

  const cartCount = cartItems.reduce((sum: number, item: any) => {
    const qty = Number(item?.quantity ?? item?.qty ?? 1) || 1;
    return sum + qty;
  }, 0);

  const isHome = pathname === "/";
  const isCheckout = pathname?.startsWith("/checkout");
  const isAccount =
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/orders") ||
    pathname?.startsWith("/account") ||
    pathname?.startsWith("/admin");

  function handleCategoriesClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (pathname === "/") {
      const target = document.getElementById("products");
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }

  function handleAccountClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (pathname?.startsWith("/login") || pathname?.startsWith("/orders")) {
      return;
    }
    const token = getToken();
    if (token) {
      e.preventDefault();
      router.push("/orders");
    }
  }

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-amber-400/55 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 backdrop-blur-md shadow-[0_-6px_24px_rgba(2,44,34,0.35)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 items-center gap-1 px-2 py-1.5">
        {/* 1. Home */}
        <Link
          href="/"
          className={`flex flex-col items-center justify-center rounded-xl py-1.5 px-1 transition-all duration-200 ${
            isHome
              ? "bg-amber-400 text-emerald-950 shadow-sm"
              : "text-emerald-100/85 hover:bg-white/10 hover:text-amber-300"
          }`}
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 10.5L12 3l9 7.5" />
            <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
          </svg>
          <span className="mt-0.5 text-[10px] font-black tracking-wide">
            Home
          </span>
        </Link>

        {/* 2. Categories */}
        <Link
          href="/#products"
          onClick={handleCategoriesClick}
          className="flex flex-col items-center justify-center rounded-xl py-1.5 px-1 text-emerald-100/85 hover:bg-white/10 hover:text-amber-300 transition-all duration-200"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
          <span className="mt-0.5 text-[10px] font-black tracking-wide">
            Categories
          </span>
        </Link>

        {/* 3. Cart */}
        <Link
          href="/checkout"
          className={`relative flex flex-col items-center justify-center rounded-xl py-1.5 px-1 transition-all duration-200 ${
            isCheckout
              ? "bg-amber-400 text-emerald-950 shadow-sm"
              : "text-emerald-100/85 hover:bg-white/10 hover:text-amber-300"
          }`}
        >
          <div className="relative">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="21" r="1.5" />
              <circle cx="20" cy="21" r="1.5" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {cartCount > 0 && (
              <span
                className={`absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-black shadow-xs ${
                  isCheckout
                    ? "bg-emerald-950 text-amber-300"
                    : "bg-amber-400 text-emerald-950"
                }`}
              >
                {cartCount}
              </span>
            )}
          </div>
          <span className="mt-0.5 text-[10px] font-black tracking-wide">
            Cart
          </span>
        </Link>

        {/* 4. Account */}
        <Link
          href="/login"
          onClick={handleAccountClick}
          className={`flex flex-col items-center justify-center rounded-xl py-1.5 px-1 transition-all duration-200 ${
            isAccount
              ? "bg-amber-400 text-emerald-950 shadow-sm"
              : "text-emerald-100/85 hover:bg-white/10 hover:text-amber-300"
          }`}
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 21a8 8 0 0 0-16 0" />
            <circle cx="12" cy="8" r="4" />
          </svg>
          <span className="mt-0.5 text-[10px] font-black tracking-wide">
            Account
          </span>
        </Link>
      </div>
    </nav>
  );
}

export default function MobileBottomNav() {
  return (
    <Suspense fallback={null}>
      <MobileBottomNavContent />
    </Suspense>
  );
}