"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/context/StoreContext";

interface NavbarProps {
  onSearch?: (query: string) => void;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

export default function Navbar({
  onSearch,
  searchQuery = "",
  onSearchChange,
}: NavbarProps) {
  const router = useRouter();
  const store = useStore() as any;
  const { user, cartCount, logout } = store || {};

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [menuOpen, setMenuOpen] = useState(false);

  const currentSearch = onSearchChange ? searchQuery : localSearch;

  function handleSearchInput(value: string) {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setLocalSearch(value);
    }

    if (onSearch) {
      onSearch(value);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = currentSearch.trim();
    setMenuOpen(false);

    if (onSearch) {
      onSearch(trimmed);
    }

    if (!onSearchChange && !onSearch) {
      router.push(
        trimmed
          ? `/?search=${encodeURIComponent(trimmed)}#products`
          : "/#products"
      );
    }
  }

  function handleLogout() {
    setMenuOpen(false);
    if (typeof logout === "function") {
      logout();
    } else if (typeof store?.logout === "function") {
      store.logout();
    }
    router.push("/");
    router.refresh();
  }

  const isAdmin = String(user?.role || "").toUpperCase() === "ADMIN";

  return (
    <header className="sticky top-0 z-40 border-b border-amber-400/25 bg-emerald-950 text-white shadow-sm">
      {/* Top Row: Mobile (Hamburger + Logo + Name + Bag) | Desktop (Logo + Name + Search + Bag + Login) */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 py-3">
        {/* Left: Mobile Hamburger + Logo + Brand Name */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            aria-label="মেনু খুলুন"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/35 bg-emerald-900/80 text-amber-300 hover:bg-emerald-900 transition"
          >
            {menuOpen ? (
              <span className="text-base font-black leading-none">✕</span>
            ) : (
              <span className="flex flex-col gap-1">
                <span className="block h-0.5 w-4 rounded bg-amber-300" />
                <span className="block h-0.5 w-4 rounded bg-amber-300" />
                <span className="block h-0.5 w-4 rounded bg-amber-300" />
              </span>
            )}
          </button>

          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 shrink-0"
          >
            <img
              src="/logo.png"
              alt="Wafi Ran"
              className="h-9 w-9 rounded-full border border-amber-400/45 bg-emerald-900 object-cover p-0.5"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <span className="text-base sm:text-lg font-black tracking-wide text-white">
              <i>WafiRan</i>
            </span>
          </Link>
        </div>

        {/* Center: Desktop Search Box */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex flex-1 max-w-md"
        >
          <div className="flex w-full items-center rounded-xl border border-amber-400/25 bg-white px-3 py-1.5 text-slate-900 shadow-2xs focus-within:ring-2 focus-within:ring-amber-400">
            <input
              type="text"
              placeholder="পণ্য খুঁজুন..."
              value={currentSearch}
              onChange={(e) => handleSearchInput(e.target.value)}
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {currentSearch && (
              <button
                type="button"
                onClick={() => handleSearchInput("")}
                aria-label="সার্চ মুছুন"
                className="ml-1.5 text-xs font-bold text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            )}
          </div>
        </form>

        {/* Right: Bag (Always visible) + Desktop Login/User */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/checkout"
            onClick={() => setMenuOpen(false)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-emerald-950 hover:bg-amber-300 transition shadow-2xs"
          >
            <span>ব্যাগ</span>
            <span className="rounded-full bg-emerald-950 px-2 py-0.5 text-[11px] font-extrabold text-amber-300">
              {cartCount ?? 0}
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="rounded-xl border border-amber-400/40 bg-emerald-900 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-emerald-800 transition"
                  >
                    অ্যাডমিন
                  </Link>
                )}
                <span className="max-w-[140px] truncate text-xs font-semibold text-emerald-100">
                  {user.name || user.email || user.phone}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-red-400/40 bg-red-950/70 px-3 py-1.5 text-xs font-bold text-red-200 hover:bg-red-900 hover:text-white transition"
                >
                  লগআউট
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-xl border border-amber-400/45 bg-emerald-900 px-3.5 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-emerald-800 transition"
              >
                লগইন
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Sub-Row: হোম, কালেকশন, আমার অর্ডার, চেকআউট */}
      <div className="hidden md:block border-t border-white/10 bg-emerald-900/75">
        <nav className="mx-auto flex max-w-7xl items-center gap-7 px-6 py-2 text-xs font-extrabold text-emerald-100">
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
      </div>

      {/* Mobile Hamburger Drawer Menu: Search + হোম, কালেকশন, আমার অর্ডার, চেকআউট + লগইন */}
      {menuOpen && (
        <div className="md:hidden border-t border-amber-400/20 bg-emerald-950 px-4 py-4 space-y-3.5 shadow-lg">
          <form onSubmit={handleSearchSubmit}>
            <input
              type="text"
              placeholder="পণ্য খুঁজুন..."
              value={currentSearch}
              onChange={(e) => handleSearchInput(e.target.value)}
              className="w-full rounded-xl border border-amber-400/25 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </form>

          <nav className="flex flex-col space-y-1 text-sm font-bold text-emerald-100">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-emerald-900 hover:text-amber-300 transition"
            >
              হোম
            </Link>
            <Link
              href="/#products"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-emerald-900 hover:text-amber-300 transition"
            >
              কালেকশন
            </Link>
            <Link
              href="/orders"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-emerald-900 hover:text-amber-300 transition"
            >
              আমার অর্ডার
            </Link>
            <Link
              href="/checkout"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-emerald-900 hover:text-amber-300 transition"
            >
              চেকআউট
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-amber-300 hover:bg-emerald-900 transition"
              >
                অ্যাডমিন প্যানেল
              </Link>
            )}
          </nav>

          <div className="border-t border-white/10 pt-3">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-emerald-100">
                  {user.name || user.email || user.phone}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="shrink-0 rounded-xl border border-red-400/40 bg-red-950/80 px-3 py-1.5 text-xs font-bold text-red-200 hover:bg-red-900 transition"
                >
                  লগআউট
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="block w-full rounded-xl bg-amber-400 py-2 text-center text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
              >
                লগইন
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}