"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearToken, getToken } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "ড্যাশবোর্ড ওভারভিউ" },
  { href: "/admin/products", label: "প্রোডাক্ট ও বিক্রির হিসাব" },
  { href: "/admin/categories", label: "ক্যাটাগরি ম্যানেজমেন্ট" },
  { href: "/admin/orders", label: "অর্ডার ও কাস্টমার লিস্ট" },
  { href: "/admin/accounts", label: "হিসাব-নিকাশ ও খরচ" },
  { href: "/admin/store-settings", label: "লোগো, ব্যানার ও ফুটার" },
  { href: "/admin/security", label: "পাসওয়ার্ড পরিবর্তন" },
];

export default function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const store = useStore() as any;

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [adminUser, setAdminUser] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      const token = getToken();
      if (!token) {
        if (active) {
          setAuthorized(false);
          setCheckingAuth(false);
        }
        router.replace("/login");
        return;
      }

      try {
        let userObj = store?.user || null;

        if (!userObj) {
          const baseUrl =
            process.env.NEXT_PUBLIC_API_URL ||
            "https://wafiranbackend-1.onrender.com/api/v1";

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 12000);

          const res = await fetch(`${baseUrl}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (res.status === 401 || res.status === 403) {
            clearToken();
            if (active) {
              setAuthorized(false);
              setCheckingAuth(false);
            }
            router.replace("/login");
            return;
          }

          if (res.ok) {
            const json = await res.json();
            userObj = json?.data?.user || json?.data || json || null;
          }
        }

        if (!active) return;

        // If user profile wasn't returned yet due to transient response shape,
        // keep session if token exists and user isn't explicitly non-admin
        const role = String(userObj?.role || "").toUpperCase();
        if (userObj && role && role !== "ADMIN") {
          setAuthorized(false);
          setCheckingAuth(false);
          router.replace("/login");
          return;
        }

        setAdminUser(userObj || { name: "Admin", role: "ADMIN" });
        setAuthorized(true);
        setCheckingAuth(false);
      } catch {
        if (!active) return;
        // On temporary network/timeout error while token is still present,
        // keep admin session instead of kicking back to /login on refresh
        if (getToken()) {
          setAdminUser(store?.user || { name: "Admin", role: "ADMIN" });
          setAuthorized(true);
          setCheckingAuth(false);
        } else {
          setAuthorized(false);
          setCheckingAuth(false);
          router.replace("/login");
        }
      }
    }

    verifyAdmin();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  function handleLogout() {
    clearToken();
    if (typeof store?.logout === "function") {
      store.logout();
    }
    setAuthorized(false);
    router.replace("/login");
    router.refresh();
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 text-sm font-semibold text-slate-600">
        অ্যাডমিন অনুমোদন যাচাই করা হচ্ছে...
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-5">
        <div className="flex items-center justify-between border-b pb-3.5">
          <div>
            <p className="text-base font-extrabold text-emerald-950">
              Wafi Ran Admin
            </p>
            <p className="text-[11px] text-slate-500">
              {adminUser?.name || "Admin"}{" "}
              {adminUser?.phone ? `• ${adminUser.phone}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="মেনু বন্ধ করুন"
            className="rounded-lg border px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            ✕
          </button>
        </div>

        <nav className="space-y-1">
          {ADMIN_NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                  isActive
                    ? "bg-emerald-800 text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t pt-3 space-y-2">
        <Link
          href="/"
          className="block rounded-xl border px-3.5 py-2 text-center text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          ← স্টোর দেখুন
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-100 transition"
        >
          লগআউট
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:border-r lg:bg-white">
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-white shadow-xl">
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-white px-4 py-3.5 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="হ্যামবার্গার মেনু খুলুন"
              className="inline-flex items-center justify-center rounded-xl border bg-slate-50 p-2 text-slate-800 hover:bg-slate-100 lg:hidden"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>

            <div>
              <h1 className="text-base font-extrabold text-emerald-950 sm:text-xl">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[11px] text-slate-500 sm:text-xs">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
            ADMIN
          </span>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}