"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/context/StoreContext";

type NavTab = "home" | "categories" | "products" | "cart";

function MobileBottomNavContent() {
  const pathname = usePathname();
  const store = useStore() as any;

  const [activeTab, setActiveTab] = useState<NavTab>("home");

  const cartItems = Array.isArray(store?.cart)
    ? store.cart
    : Array.isArray(store?.items)
    ? store.items
    : [];

  const cartCount = cartItems.reduce((sum: number, item: any) => {
    const qty = Number(item?.quantity ?? item?.qty ?? 1) || 1;
    return sum + qty;
  }, 0);

  useEffect(() => {
    if (pathname?.startsWith("/checkout")) {
      setActiveTab("cart");
    }
  }, [pathname]);

  function scrollToId(id: string) {
    if (pathname !== "/") return;
    const target =
      document.getElementById(id) || document.getElementById("products");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function getItemClass(tab: NavTab) {
    const isSelected = activeTab === tab;
    return `flex flex-col items-center justify-center rounded-xl py-1.5 px-1 transition-all duration-150 select-none active:scale-95 ${
      isSelected
        ? "bg-amber-400 text-emerald-950 shadow-sm ring-1 ring-amber-200/80"
        : "text-emerald-100/90 hover:bg-amber-400/20 hover:text-amber-300"
    }`;
  }

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-amber-400/55 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 backdrop-blur-md shadow-[0_-6px_24px_rgba(2,44,34,0.45)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 items-center gap-1 px-1.5 py-1.5">
        <Link
          href="/"
          onPointerDown={() => setActiveTab("home")}
          onClick={() => {
            setActiveTab("home");
            if (pathname === "/") {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          className={getItemClass("home")}
        >
          <svg
            className="h-4 w-4"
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
          <span className="mt-0.5 text-[9.5px] font-black tracking-wide">
            Home
          </span>
        </Link>

        <Link
          href="/#categories"
          onPointerDown={() => setActiveTab("categories")}
          onClick={() => {
            setActiveTab("categories");
            scrollToId("categories");
          }}
          className={getItemClass("categories")}
        >
          <svg
            className="h-4 w-4"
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
          <span className="mt-0.5 text-[9.5px] font-black tracking-wide">
            Categories
          </span>
        </Link>

        <Link
          href="/#products"
          onPointerDown={() => setActiveTab("products")}
          onClick={() => {
            setActiveTab("products");
            scrollToId("products");
          }}
          className={getItemClass("products")}
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
          <span className="mt-0.5 text-[9.5px] font-black tracking-wide">
            Products
          </span>
        </Link>

        <Link
          href="/checkout"
          onPointerDown={() => setActiveTab("cart")}
          onClick={() => setActiveTab("cart")}
          className={`relative ${getItemClass("cart")}`}
        >
          <div className="relative">
            <svg
              className="h-4 w-4"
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
                className={`absolute -right-2.5 -top-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[8px] font-black shadow-xs ${
                  activeTab === "cart"
                    ? "bg-emerald-950 text-amber-300"
                    : "bg-amber-400 text-emerald-950"
                }`}
              >
                {cartCount}
              </span>
            )}
          </div>
          <span className="mt-0.5 text-[9.5px] font-black tracking-wide">
            Cart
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