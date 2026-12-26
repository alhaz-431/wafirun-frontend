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
  { href: "/admin/gift", label: "🎁 গিফট ম্যানেজমেন্ট" },
  { href: "/admin/offers", label: "অফার ও পপ-আপ কার্ড" },
  { href: "/admin/orders", label: "অর্ডার ও কাস্টমার লিস্ট" },
  { href: "/admin/accounts", label: "হিসাব-নিকাশ ও খরচ" },
  { href: "/admin/notices", label: "📢 বিজ্ঞপ্তি / নোটিশ" },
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
  }, [router, store?.user]);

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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-950 px-4 text-sm font-bold text-amber-300">
        ✦ অ্যাডমিন অনুমোদন যাচাই করা হচ্ছে...
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 p-4 text-white">
      <div className="space-y-5 overflow-y-auto pr-0.5">
        <div className="flex items-center justify-between gap-2 border-b border-amber-400/30 pb-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="WafiRan"
              className="h-10 w-10 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/50 shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="min-w-0">
              <p className="text-sm font-black tracking-tight text-amber-300 truncate">
                Wafi Ran Admin
              </p>
              <p className="text-[11px] text-emerald-100/80 truncate">
                {adminUser?.name || "Admin"}{" "}
                {adminUser?.phone ? `• ${adminUser.phone}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="মেনু বন্ধ করুন"
            className="rounded-lg border border-amber-400/40 bg-white/10 px-2 py-1 text-xs font-black text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition lg:hidden cursor-pointer"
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
                className={`block rounded-xl px-3.5 py-2.5 text-xs font-extrabold transition ${
                  isActive
                    ? "bg-amber-400 text-emerald-950 shadow-sm"
                    : "text-emerald-50/90 hover:bg-white/10 hover:text-amber-300"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-amber-400/25 pt-3 space-y-2 shrink-0">
        <Link
          href="/"
          className="block rounded-xl border border-amber-400/45 bg-emerald-950/60 px-3.5 py-2 text-center text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition"
        >
          ← স্টোর দেখুন
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full rounded-xl border border-red-400/40 bg-red-950/50 px-3.5 py-2 text-xs font-extrabold text-red-200 hover:bg-red-600 hover:text-white transition cursor-pointer"
        >
          লগআউট
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:border-r lg:border-amber-400/35">
        <div className="sticky top-0 h-screen">{sidebarBody}</div>
      </aside>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-amber-400/40 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 px-4 py-3.5 text-white shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="হ্যামবার্গার মেনু খুলুন"
              className="inline-flex items-center justify-center rounded-xl border border-amber-400/45 bg-white/10 p-2 text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition lg:hidden cursor-pointer"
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

            <div className="min-w-0">
              <h1 className="text-base font-black text-amber-300 sm:text-xl truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[11px] text-emerald-100/85 sm:text-xs truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <span className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-black text-emerald-950 shrink-0">
            ADMIN
          </span>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}