"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, clearToken, getToken } from "@/lib/api";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

const COLLECTED_STORAGE_KEY = "wafiran_collected_revenue_orders_v1";

type PeriodFilter = "ALL" | "TODAY" | "MONTH";

interface CollectedRecord {
  orderId: string;
  badge: string;
  amount: number;
  collectedAt: string;
}

function getOrderId(order: any): string {
  return String(order?.id ?? order?._id ?? order?.orderNumber ?? "");
}

function formatOrderBadge(order: any): string {
  const rawOrderNo = order?.orderNo ?? order?.orderNumber;
  if (
    rawOrderNo !== undefined &&
    rawOrderNo !== null &&
    String(rawOrderNo).trim() !== ""
  ) {
    const num = Number(rawOrderNo);
    if (!Number.isNaN(num) && num > 0) {
      return `WR-${String(num).padStart(4, "0")}`;
    }
    return String(rawOrderNo);
  }
  const id = getOrderId(order);
  return id ? id.slice(-6) : "ORDER";
}

function getOrderDate(order: any): Date | null {
  const raw =
    order?.createdAt ||
    order?.created_at ||
    order?.orderDate ||
    order?.updatedAt ||
    null;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateTimeBn(date: Date | null): string {
  if (!date) return "তারিখ ও সময় পাওয়া যায়নি";
  try {
    return date.toLocaleString("bn-BD", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return date.toLocaleString();
  }
}

function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isSameLocalMonth(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
  );
}

function getOrderItems(order: any): any[] {
  const raw =
    order?.items ||
    order?.orderItems ||
    order?.products ||
    order?.cartItems ||
    [];
  return Array.isArray(raw) ? raw : [];
}

function extractOrdersList(res: any): any[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.orders)) return res.data.orders;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.orders)) return res.orders;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

function getStatusBadge(status: string) {
  switch (status) {
    case "CONFIRMED":
      return "bg-emerald-100 text-emerald-950 border-emerald-300";
    case "DELIVERED":
      return "bg-emerald-950 text-amber-300 border-amber-400/50";
    case "SHIPPED":
      return "bg-teal-100 text-teal-950 border-teal-300";
    case "CANCELLED":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-amber-100 text-amber-950 border-amber-300";
  }
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const apiAny = api as any;
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [updatingId, setUpdatingId] = useState<string>("");
  const [deletingId, setDeletingId] = useState<string>("");
  const [collectingId, setCollectingId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("ALL");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [year, setYear] = useState<number>(2026);
  const [collectedMap, setCollectedMap] = useState<Record<string, CollectedRecord>>({});

  useEffect(() => {
    const current = new Date();
    setNow(current);
    setYear(current.getFullYear());

    try {
      const saved = localStorage.getItem(COLLECTED_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          setCollectedMap(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const baseUrl = (
    process.env.NEXT_PUBLIC_API_URL ||
    "https://wafiranbackend-1.onrender.com/api/v1"
  ).replace(/\/+$/, "");

  const loadAdminOrders = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const token = getToken();
      if (!token) {
        throw new Error("লগইন করুন (token পাওয়া যায়নি)");
      }

      let res: any;
      if (typeof apiAny.getAdminOrders === "function") {
        res = await apiAny.getAdminOrders(token);
      } else {
        const response = await fetch(`${baseUrl}/orders/admin/all`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data?.message || "অ্যাডমিন অর্ডার তালিকা আনা যায়নি।");
        }
        res = data;
      }

      setOrders(extractOrdersList(res));
    } catch (err: any) {
      setErrorMsg(err?.message || "অর্ডার লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, [apiAny, baseUrl]);

  useEffect(() => {
    loadAdminOrders();
  }, [loadAdminOrders]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [sidebarOpen]);

  const accountSummary = useMemo(() => {
    const records = Object.values(collectedMap);
    const totalCollectedAccount = records.reduce(
      (sum, item) => sum + (Number(item?.amount) || 0),
      0
    );
    return {
      totalCollectedAccount,
      collectedCount: records.length,
    };
  }, [collectedMap]);

  const stats = useMemo(() => {
    let todayCount = 0;
    let todayAmount = 0;
    let monthCount = 0;
    let monthAmount = 0;

    for (const o of orders) {
      const amt = Number(o?.totalAmount ?? o?.total ?? o?.grandTotal ?? 0) || 0;
      const d = getOrderDate(o);
      if (d && now) {
        if (isSameLocalDay(d, now)) {
          todayCount += 1;
          todayAmount += amt;
        }
        if (isSameLocalMonth(d, now)) {
          monthCount += 1;
          monthAmount += amt;
        }
      }
    }

    return {
      totalCount: orders.length,
      todayCount,
      todayAmount,
      monthCount,
      monthAmount,
    };
  }, [orders, now]);

  async function handleStatusChange(orderId: string, nextStatus: string) {
    const token = getToken();
    if (!token) {
      setErrorMsg("লগইন করুন (token পাওয়া যায়নি)");
      return;
    }

    setUpdatingId(orderId);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      if (typeof apiAny.updateOrderStatus === "function") {
        await apiAny.updateOrderStatus(orderId, nextStatus, token);
      } else {
        const response = await fetch(`${baseUrl}/orders/admin/${orderId}/status`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data?.message || "স্ট্যাটাস আপডেট করা যায়নি।");
        }
      }

      setOrders((prev) =>
        prev.map((o) =>
          getOrderId(o) === orderId ? { ...o, status: nextStatus } : o
        )
      );
    } catch (err: any) {
      setErrorMsg(err?.message || "স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।");
    } finally {
      setUpdatingId("");
    }
  }

  async function handleCollectRevenue(order: any) {
    const orderId = getOrderId(order);
    if (!orderId) return;

    if (collectedMap[orderId]) {
      setSuccessMsg(
        `#${formatOrderBadge(order)} এর টাকা ইতিমধ্যে অ্যাকাউন্টে যুক্ত আছে।`
      );
      return;
    }

    const amount =
      Number(order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0) || 0;
    const badge = formatOrderBadge(order);

    setCollectingId(orderId);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const token = getToken();

      if (typeof apiAny.collectOrderRevenue === "function") {
        await apiAny.collectOrderRevenue(orderId, { amount }, token);
      } else if (token) {
        try {
          await fetch(`${baseUrl}/orders/admin/${orderId}/collect-revenue`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ amount, status: "COLLECTED" }),
          });
        } catch {
          // fallback to local account ledger
        }
      }

      const nextMap: Record<string, CollectedRecord> = {
        ...collectedMap,
        [orderId]: {
          orderId,
          badge,
          amount,
          collectedAt: new Date().toISOString(),
        },
      };

      setCollectedMap(nextMap);
      try {
        localStorage.setItem(COLLECTED_STORAGE_KEY, JSON.stringify(nextMap));
      } catch {
        // ignore storage errors
      }

      setSuccessMsg(
        `সফল! অর্ডার #${badge} বাবদ ৳${amount.toLocaleString()} অ্যাকাউন্টে যুক্ত হয়েছে।`
      );
    } catch (err: any) {
      setErrorMsg(
        err?.message || "Collected Revenue অ্যাকাউন্টে যুক্ত করা যায়নি।"
      );
    } finally {
      setCollectingId("");
    }
  }

  async function handleDeleteOrder(orderId: string, badge: string) {
    const token = getToken();
    if (!token) {
      setErrorMsg("লগইন করুন (token পাওয়া যায়নি)");
      return;
    }

    const ok = window.confirm(
      `অর্ডার #${badge} তালিকা থেকে স্থায়ীভাবে রিমুভ করতে চান?`
    );
    if (!ok) return;

    setDeletingId(orderId);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      if (typeof apiAny.deleteAdminOrder === "function") {
        await apiAny.deleteAdminOrder(orderId, token);
      } else if (typeof apiAny.deleteOrder === "function") {
        await apiAny.deleteOrder(orderId, token);
      } else {
        const response = await fetch(`${baseUrl}/orders/admin/${orderId}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data?.message || "অর্ডার রিমুভ করা যায়নি।");
        }
      }

      setOrders((prev) => prev.filter((o) => getOrderId(o) !== orderId));
    } catch (err: any) {
      setErrorMsg(err?.message || "অর্ডার রিমুভ করতে সমস্যা হয়েছে।");
    } finally {
      setDeletingId("");
    }
  }

  function handleLogout() {
    clearToken();
    router.push("/login");
    router.refresh();
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const st = String(o?.status || "PENDING").toUpperCase();
      if (statusFilter !== "ALL" && st !== statusFilter) return false;

      if (periodFilter === "TODAY") {
        const d = getOrderDate(o);
        return d && now ? isSameLocalDay(d, now) : false;
      }
      if (periodFilter === "MONTH") {
        const d = getOrderDate(o);
        return d && now ? isSameLocalMonth(d, now) : false;
      }
      return true;
    });
  }, [orders, statusFilter, periodFilter, now]);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4 sm:p-5 text-emerald-100">
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-amber-400/25 pb-4">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="WafiRan"
              className="h-10 w-10 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/40 shadow-sm shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="min-w-0">
              <span className="block truncate text-base font-black tracking-wide text-white">
                WafiRan
              </span>
              <span className="block truncate text-[10px] font-bold uppercase tracking-widest text-amber-300">
                Admin Panel
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="সাইডবার বন্ধ করুন"
            className="lg:hidden rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        <nav className="space-y-1.5 text-xs font-extrabold">
          <Link
            href="/admin"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-emerald-100 hover:bg-emerald-900 hover:text-amber-300 hover:shadow-md transition"
          >
            <span>📊 ড্যাশবোর্ড</span>
            <span className="text-[10px] text-amber-300/70">→</span>
          </Link>

          <Link
            href="/admin/orders"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-between rounded-xl border border-amber-400/45 bg-gradient-to-r from-amber-400/20 to-amber-300/10 px-3.5 py-2.5 text-amber-300 shadow-sm transition"
          >
            <span>📦 সব অর্ডার</span>
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-emerald-950">
              {stats.totalCount}
            </span>
          </Link>

          <Link
            href="/"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-emerald-100 hover:bg-emerald-900 hover:text-amber-300 hover:shadow-md transition"
          >
            <span>🛍️ স্টোর ফ্রন্ট দেখুন</span>
            <span className="text-[10px] text-amber-300/70">↗</span>
          </Link>
        </nav>
      </div>

      <div className="border-t border-white/10 pt-4 space-y-3">
        <div className="rounded-2xl border border-amber-400/35 bg-emerald-900/80 p-3 text-[11px] leading-relaxed shadow-xs">
          <p className="font-extrabold text-amber-300">💰 Collected Account</p>
          <p className="mt-0.5 text-sm font-black text-white">
            ৳{accountSummary.totalCollectedAccount.toLocaleString()}
          </p>
          <p className="text-[10px] text-emerald-100/80">
            {accountSummary.collectedCount} টি অর্ডার যুক্ত হয়েছে
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full rounded-xl border border-red-400/40 bg-red-950/75 px-3.5 py-2.5 text-xs font-extrabold text-red-200 hover:bg-red-600 hover:text-white hover:shadow-md transition cursor-pointer"
        >
          লগআউট করুন
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-gradient-to-b from-emerald-950/[0.04] via-slate-50 to-amber-50/30 lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 bg-gradient-to-b from-emerald-950 via-emerald-950 to-slate-950 border-r-2 border-amber-400/45 shadow-xl">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed left-0 top-0 bottom-0 z-10 w-72 max-w-[85vw] bg-gradient-to-b from-emerald-950 via-emerald-950 to-slate-950 border-r-2 border-amber-400/50 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content + Footer Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Admin Navbar */}
        <header className="sticky top-0 z-30 border-b border-amber-400/30 bg-emerald-950/95 backdrop-blur-xs text-white shadow-md">
          <div className="mx-auto max-w-6xl px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="সাইডবার খুলুন"
                className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/45 bg-emerald-900 text-amber-300 hover:bg-amber-400 hover:text-emerald-950 hover:shadow-md transition cursor-pointer shrink-0"
              >
                ☰
              </button>
              <div className="min-w-0">
                <span className="block truncate text-xs sm:text-sm font-black tracking-wide text-white">
                  WafiRan Admin
                </span>
                <span className="hidden sm:inline-block rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                  Mymensingh Store
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Link
                href="/admin"
                className="rounded-xl border border-amber-400/40 bg-emerald-900 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 hover:shadow-md transition whitespace-nowrap"
              >
                ড্যাশবোর্ড
              </Link>
              <Link
                href="/"
                className="rounded-xl bg-amber-400 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-black text-emerald-950 hover:bg-amber-300 hover:shadow-md transition whitespace-nowrap"
              >
                স্টোর
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-6xl px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
          {/* Banner Card */}
          <div className="rounded-2xl sm:rounded-3xl border border-amber-400/40 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-4 sm:p-6 text-white shadow-lg hover:shadow-xl transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                ✦ WafiRan Admin Orders
              </p>
              <h1 className="mt-1 text-lg sm:text-2xl font-black tracking-tight">
                সব কাস্টমার অর্ডার ({filteredOrders.length})
              </h1>
              <p className="mt-1 text-xs text-emerald-100/85 leading-relaxed">
                ডেলিভারি শেষে টাকা হাতে পেলে Collected Revenue বাটনে ক্লিক করে অ্যাকাউন্টে যুক্ত করুন।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={loadAdminOrders}
                className="flex-1 sm:flex-initial rounded-xl border border-amber-400/45 bg-emerald-950/75 px-3.5 py-2 text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 hover:shadow-md transition cursor-pointer"
              >
                ↻ রিফ্রেশ
              </button>
              <Link
                href="/admin"
                className="flex-1 sm:flex-initial text-center rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 hover:shadow-md transition"
              >
                ← ড্যাশবোর্ড
              </Link>
            </div>
          </div>

          {successMsg && (
            <div className="rounded-2xl border border-emerald-400/50 bg-emerald-50 px-4 py-3 text-xs font-extrabold text-emerald-950 shadow-sm flex items-center justify-between gap-2">
              <span>{successMsg}</span>
              <button
                type="button"
                onClick={() => setSuccessMsg("")}
                className="text-emerald-800 hover:text-emerald-950 font-black cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Daily, Monthly & Collected Account Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setPeriodFilter("TODAY")}
              className={`text-left rounded-2xl border p-4 bg-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition cursor-pointer ${
                periodFilter === "TODAY"
                  ? "border-amber-400 ring-2 ring-amber-400/50"
                  : "border-emerald-950/15 hover:border-amber-400/70"
              }`}
            >
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                আজকের অর্ডার (Daily)
              </p>
              <p className="mt-1 text-xl sm:text-2xl font-black text-emerald-950">
                {stats.todayCount} টি
              </p>
              <p className="mt-0.5 text-xs font-bold text-amber-700">
                মোট: ৳{stats.todayAmount.toLocaleString()}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setPeriodFilter("MONTH")}
              className={`text-left rounded-2xl border p-4 bg-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition cursor-pointer ${
                periodFilter === "MONTH"
                  ? "border-amber-400 ring-2 ring-amber-400/50"
                  : "border-emerald-950/15 hover:border-amber-400/70"
              }`}
            >
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                এই মাসের অর্ডার (Monthly)
              </p>
              <p className="mt-1 text-xl sm:text-2xl font-black text-emerald-950">
                {stats.monthCount} টি
              </p>
              <p className="mt-0.5 text-xs font-bold text-amber-700">
                মোট: ৳{stats.monthAmount.toLocaleString()}
              </p>
            </button>

            <div className="text-left rounded-2xl border border-amber-400/50 p-4 bg-gradient-to-br from-emerald-950 to-emerald-900 text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Collected Revenue (Account)
              </p>
              <p className="mt-1 text-xl sm:text-2xl font-black text-white">
                ৳{accountSummary.totalCollectedAccount.toLocaleString()}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-emerald-100/85">
                যুক্ত হওয়া অর্ডার: {accountSummary.collectedCount} টি
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setPeriodFilter("ALL");
                setStatusFilter("ALL");
              }}
              className="text-left rounded-2xl border border-emerald-950/15 p-4 bg-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition cursor-pointer"
            >
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                সর্বমোট অর্ডার (All Time)
              </p>
              <p className="mt-1 text-xl sm:text-2xl font-black text-emerald-950">
                {stats.totalCount} টি
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">
                ক্লিক করে সব অর্ডার দেখুন
              </p>
            </button>
          </div>

          {/* Period & Status Filter Pills */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {(
                [
                  { key: "ALL", label: "সব সময়" },
                  { key: "TODAY", label: `আজকের (${stats.todayCount})` },
                  { key: "MONTH", label: `এই মাসের (${stats.monthCount})` },
                ] as const
              ).map((p) => {
                const active = periodFilter === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setPeriodFilter(p.key)}
                    className={`rounded-xl border px-3 py-1.5 text-[11px] sm:text-xs font-extrabold shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer ${
                      active
                        ? "bg-amber-400 text-emerald-950 border-amber-500 shadow-md"
                        : "bg-white text-emerald-950 border-emerald-950/15 hover:border-amber-400"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {["ALL", ...ORDER_STATUSES].map((st) => {
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-xl border px-3 py-1.5 text-[11px] sm:text-xs font-extrabold shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer ${
                      active
                        ? "bg-emerald-950 text-amber-300 border-amber-400/60 shadow-md"
                        : "bg-white text-emerald-950 border-emerald-950/15 hover:border-amber-400"
                    }`}
                  >
                    {st === "ALL" ? "সব স্ট্যাটাস" : st}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-emerald-950/15 bg-white p-8 text-center text-sm font-bold text-slate-600 shadow-sm">
              অর্ডার তালিকা লোড হচ্ছে...
            </div>
          ) : errorMsg ? (
            <div className="rounded-2xl border border-red-200 bg-white p-6 sm:p-8 text-center space-y-3 shadow-sm">
              <p className="text-sm font-bold text-red-700">{errorMsg}</p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/login"
                  className="inline-block rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 hover:shadow-md transition"
                >
                  অ্যাডমিন লগইন
                </Link>
                <Link
                  href="/"
                  className="inline-block rounded-xl bg-emerald-950 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-emerald-900 hover:shadow-md transition"
                >
                  হোম পেজে ফিরুন
                </Link>
              </div>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-emerald-950/15 bg-white p-10 text-center shadow-sm">
              <p className="text-sm font-extrabold text-slate-700">
                এই ফিল্টারে কোনো অর্ডার পাওয়া যায়নি।
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order, idx) => {
                const oid = getOrderId(order) || String(idx + 1);
                const badge = formatOrderBadge(order);
                const status = String(order?.status || "PENDING").toUpperCase();
                const total = Number(
                  order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0
                );
                const deliveryFee = Number(
                  order?.deliveryFee ?? order?.shippingFee ?? 0
                );
                const customerName =
                  order?.customerName || order?.user?.name || "Guest Customer";
                const phone = order?.phone || order?.user?.phone || "-";
                const district = order?.district || "-";
                const address = order?.address || "-";
                const items = getOrderItems(order);
                const orderDate = getOrderDate(order);
                const isCollected = Boolean(collectedMap[oid]);
                const canCollect = status === "DELIVERED";

                return (
                  <div
                    key={oid}
                    className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md hover:shadow-xl hover:border-amber-400/75 hover:-translate-y-0.5 transition-all duration-200 space-y-3.5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg border border-amber-400/40 bg-emerald-950 px-2.5 sm:px-3 py-1 text-xs font-black text-amber-300 shadow-2xs">
                            #{badge}
                          </span>
                          <span className="text-sm font-black text-emerald-950">
                            মোট: ৳{total.toLocaleString()}
                          </span>
                          {deliveryFee > 0 && (
                            <span className="text-[11px] font-semibold text-slate-500">
                              (ডেলিভারি: ৳{deliveryFee})
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-semibold text-emerald-900/80">
                          🕒 অর্ডারের সময়: {formatDateTimeBn(orderDate)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
                        <span
                          className={`rounded-xl border px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-extrabold ${getStatusBadge(
                            status
                          )}`}
                        >
                          {status}
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={
                              !canCollect || isCollected || collectingId === oid
                            }
                            onClick={() => handleCollectRevenue(order)}
                            title={
                              isCollected
                                ? "ইতিমধ্যে অ্যাকাউন্টে যুক্ত হয়েছে"
                                : canCollect
                                ? "টাকা হাতে পেলে অ্যাকাউন্টে যুক্ত করুন"
                                : "আগে স্ট্যাটাস DELIVERED করুন"
                            }
                            className={`rounded-xl px-3 py-1.5 text-[11px] sm:text-xs font-black transition cursor-pointer ${
                              isCollected
                                ? "border border-emerald-300 bg-emerald-100 text-emerald-900 cursor-default"
                                : canCollect
                                ? "bg-gradient-to-r from-amber-400 to-amber-300 text-emerald-950 shadow-xs hover:brightness-105 hover:shadow-md"
                                : "border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                            }`}
                          >
                            {collectingId === oid
                              ? "যুক্ত হচ্ছে..."
                              : isCollected
                              ? "✓ Collected"
                              : "Collected Revenue"}
                          </button>

                          <select
                            value={status}
                            disabled={updatingId === oid || deletingId === oid}
                            onChange={(e) =>
                              handleStatusChange(oid, e.target.value)
                            }
                            aria-label="অর্ডার স্ট্যাটাস পরিবর্তন করুন"
                            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-extrabold text-emerald-950 hover:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400 transition cursor-pointer"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={deletingId === oid}
                            onClick={() => handleDeleteOrder(oid, badge)}
                            title="অর্ডার রিমুভ করুন"
                            aria-label="অর্ডার রিমুভ করুন"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-xs font-black text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 hover:shadow-md transition cursor-pointer disabled:opacity-50"
                          >
                            {deletingId === oid ? "…" : "✕"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-2 grid-cols-1 sm:grid-cols-3 text-xs bg-emerald-950/[0.03] rounded-xl p-3 border border-emerald-950/10 break-words">
                      <div>
                        <span className="text-slate-500">কাস্টমার: </span>
                        <span className="font-bold text-emerald-950">
                          {customerName}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">ফোন: </span>
                        <span className="font-bold text-emerald-950">
                          {phone}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">জেলা: </span>
                        <span className="font-bold text-emerald-950">
                          {district}
                        </span>
                      </div>
                      <div className="sm:col-span-3">
                        <span className="text-slate-500">ঠিকানা: </span>
                        <span className="font-semibold text-slate-800">
                          {address}
                        </span>
                      </div>
                    </div>

                    {items.length > 0 && (
                      <ul className="divide-y divide-slate-100 text-xs">
                        {items.map((it, i) => {
                          const pName =
                            it?.product?.title ||
                            it?.product?.name ||
                            it?.title ||
                            it?.name ||
                            "প্রোডাক্ট";
                          const qty =
                            Number(it?.quantity ?? it?.qty ?? 1) || 1;
                          const unitPrice = Number(
                            it?.price ?? it?.product?.price ?? 0
                          );

                          return (
                            <li
                              key={it?.id || it?._id || i}
                              className="flex items-start sm:items-center justify-between gap-2 py-2"
                            >
                              <span className="font-semibold text-slate-800 break-words">
                                {pName} × {qty}
                                {it?.size ? ` • সাইজ: ${it.size}` : ""}
                                {it?.color ? ` • কালার: ${it.color}` : ""}
                              </span>
                              <span className="font-extrabold text-emerald-950 shrink-0">
                                ৳{(unitPrice * qty).toLocaleString()}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>

        {/* Admin Footer */}
        <footer className="mt-10 border-t-2 border-amber-400/50 bg-gradient-to-r from-emerald-950 via-emerald-950 to-slate-950 py-4 px-4 sm:px-6 text-[11px] text-emerald-200/80 shadow-inner">
          <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>
              © {year} WafiRan Admin. All rights reserved.{" "}
              <i>
                <b>Made By Alfa-Z</b>
              </i>
            </span>
            <Link
              href="/"
              className="text-amber-300 hover:underline font-bold"
            >
              ← স্টোরে ফিরে যান
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}