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
  { href: "/admin/mystery-box", label: "📦 মিস্ট্রি বক্স ম্যানেজমেন্ট" },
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
            className="lg:hidden rounded-lg border border-amber-400/40 px-2 py-1 text-xs font-bold text-amber-200 hover:bg-white/10 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <nav className="space-y-1">
          {ADMIN_NAV_ITEMS.map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname?.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                  active
                    ? "bg-amber-400 text-emerald-950 shadow-sm"
                    : "text-emerald-50 hover:bg-white/10"
                }`}
              >
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-4 space-y-2 border-t border-amber-400/30 pt-3.5">
        <Link
          href="/"
          className="block w-full rounded-xl border border-amber-400/40 bg-white/10 px-3 py-2 text-center text-xs font-extrabold text-amber-200 hover:bg-white/15 transition"
        >
          ← স্টোর ফ্রন্ট দেখুন
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full rounded-xl bg-rose-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-rose-500 transition cursor-pointer"
        >
          লগআউট
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-emerald-950/15">
          <div className="sticky top-0 h-screen">{sidebarBody}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="w-64 max-w-[82vw] h-full shadow-2xl">
              {sidebarBody}
            </div>
            <div
              className="flex-1 bg-black/55 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
            />
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur px-4 py-3.5 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden rounded-xl border border-emerald-950/20 bg-emerald-950 px-3 py-2 text-xs font-extrabold text-amber-300 cursor-pointer"
                >
                  ☰ মেনু
                </button>
                <div className="min-w-0">
                  <h1 className="text-lg sm:text-xl font-black text-emerald-950 truncate">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-xs text-slate-600 truncate">{subtitle}</p>
                  )}
                </div>
              </div>

              <div className="hidden sm:flex items-center gap-2 shrink-0">
                <Link
                  href="/admin/mystery-box"
                  className="rounded-xl border border-amber-400/50 bg-emerald-950 px-3 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition"
                >
                  📦 মিস্ট্রি বক্স
                </Link>
              </div>
            </div>
          </header>

          <main className="flex-1 min-w-0 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}