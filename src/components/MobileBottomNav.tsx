"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type NavTab = "home" | "categories" | "products" | "tracker";

const HEADER_OFFSET = 88; // টপ ন্যাভবারের উচ্চতা অনুযায়ী অ্যাডজাস্ট করুন

function MobileBottomNavContent() {
  const pathname = usePathname();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<NavTab>("home");

  useEffect(() => {
    if (pathname?.startsWith("/orders") || pathname?.startsWith("/track")) {
      setActiveTab("tracker");
    } else if (pathname?.startsWith("/products")) {
      setActiveTab("products");
    } else if (pathname === "/") {
      setActiveTab((prev) =>
        prev === "categories" || prev === "products" ? prev : "home"
      );
    }
  }, [pathname]);

  function smoothScrollToElement(id: string): boolean {
    const target =
      document.getElementById(id) ||
      (id === "categories" ? document.getElementById("products") : null);
    if (!target) return false;

    const top =
      target.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: "smooth",
    });
    return true;
  }

  function handleSectionNav(
    e: React.MouseEvent<HTMLAnchorElement>,
    tab: "categories" | "products"
  ) {
    setActiveTab(tab);

    if (pathname === "/") {
      e.preventDefault();
      const scrolled = smoothScrollToElement(tab);
      if (!scrolled) {
        router.push(`/#${tab}`);
      }
    }
  }

  function handleHomeNav(e: React.MouseEvent<HTMLAnchorElement>) {
    setActiveTab("home");
    if (pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function getItemClass(tab: NavTab) {
    const isSelected = activeTab === tab;
    return `flex flex-col items-center justify-center rounded-xl py-1.5 px-1 transition-colors duration-100 select-none touch-manipulation active:scale-95 ${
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
          prefetch
          onClick={handleHomeNav}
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
          prefetch
          onClick={(e) => handleSectionNav(e, "categories")}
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
          prefetch
          onClick={(e) => handleSectionNav(e, "products")}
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
          href="/orders"
          prefetch
          onClick={() => setActiveTab("tracker")}
          className={getItemClass("tracker")}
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
            <rect x="1" y="3" width="15" height="13" rx="2" />
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
          </svg>
          <span className="mt-0.5 text-[9.5px] font-black tracking-wide">
            Tracker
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