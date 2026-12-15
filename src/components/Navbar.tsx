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
      router.push(trimmed ? `/?search=${encodeURIComponent(trimmed)}` : "/");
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
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-4 py-3">
        {/* Mobile Hamburger + Brand Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="মেনু খুলুন"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border text-slate-800 hover:bg-slate-50"
          >
            {menuOpen ? (
              <span className="text-base font-bold leading-none">✕</span>
            ) : (
              <span className="flex flex-col gap-1">
                <span className="block h-0.5 w-4 rounded bg-slate-800" />
                <span className="block h-0.5 w-4 rounded bg-slate-800" />
                <span className="block h-0.5 w-4 rounded bg-slate-800" />
              </span>
            )}
          </button>

          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 shrink-0"
          >
            <img
              src="/logo.png"
              alt="Wafi Ran"
              className="h-9 w-9 rounded-full border object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <span className="text-base font-extrabold text-emerald-950">
              <i>WafiRan</i>
            </span>
          </Link>
        </div>

        {/* Desktop & Tablet Search */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden sm:flex flex-1 max-w-md"
        >
          <input
            type="text"
            placeholder="পণ্য খুঁজুন..."
            value={currentSearch}
            onChange={(e) => handleSearchInput(e.target.value)}
            className="w-full rounded-xl border px-3.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/checkout"
            onClick={() => setMenuOpen(false)}
            className="rounded-xl border px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            ব্যাগ ({cartCount ?? 0})
          </Link>

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="rounded-xl bg-emerald-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-950"
                  >
                    অ্যাডমিন
                  </Link>
                )}
                <span className="text-xs font-semibold text-slate-700">
                  {user.name || user.email || user.phone}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                >
                  লগআউট
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="rounded-xl bg-emerald-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-900"
              >
                লগইন
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {menuOpen && (
        <div className="md:hidden border-t bg-white px-4 py-4 space-y-3 shadow-sm">
          <form onSubmit={handleSearchSubmit} className="sm:hidden">
            <input
              type="text"
              placeholder="পণ্য খুঁজুন..."
              value={currentSearch}
              onChange={(e) => handleSearchInput(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </form>

          <nav className="flex flex-col space-y-1.5 text-sm font-semibold text-slate-800">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-slate-50"
            >
              হোম
            </Link>
            <Link
              href="/checkout"
              onClick={() => setMenuOpen(false)}
              className="rounded-xl px-3 py-2 hover:bg-slate-50"
            >
              ব্যাগ ও চেকআউট ({cartCount ?? 0})
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-emerald-900 hover:bg-emerald-50"
              >
                অ্যাডমিন ড্যাশবোর্ড
              </Link>
            )}
          </nav>

          <div className="border-t pt-3">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 truncate">
                  {user.name || user.email || user.phone}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 shrink-0"
                >
                  লগআউট
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="block w-full rounded-xl bg-emerald-800 py-2 text-center text-xs font-bold text-white hover:bg-emerald-900"
              >
                লগইন / রেজিস্টার
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}