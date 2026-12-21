"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

type PeriodFilter = "ALL" | "TODAY" | "MONTH";

interface CollectedRecord {
  orderId: string;
  badge: string;
  amount: number;
  collectedAt: string;
}

function getOrderId(order: any): string {
  return String(order?.id ?? order?._id ?? order?.orderNumber ?? "").trim();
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

function getOrderAmount(order: any): number {
  return (
    Number(order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0) || 0
  );
}

function formatTk(amount: number): string {
  return `Tk ৳${(Number(amount) || 0).toLocaleString()}`;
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
  const [collectedMap, setCollectedMap] = useState<
    Record<string, CollectedRecord>
  >({});

  const ordersRef = useRef<any[]>([]);
  ordersRef.current = orders;

  const baseUrl = (
    process.env.NEXT_PUBLIC_API_URL ||
    "https://wafiranbackend-1.onrender.com/api/v1"
  ).replace(/\/+$/, "");

  const syncCollectedFromApi = useCallback(async () => {
    try {
      const token = getToken();
      const response = await fetch(`${baseUrl}/accounts/summary?month=ALL`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: "no-store",
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok || json?.success === false) return;

      const list = Array.isArray(json?.data?.collectedOrders)
        ? json.data.collectedOrders
        : [];

      const apiMap: Record<string, CollectedRecord> = {};
      for (const o of list) {
        const oid = getOrderId(o);
        if (!oid) continue;
        apiMap[oid] = {
          orderId: oid,
          badge: formatOrderBadge(o),
          amount: getOrderAmount(o),
          collectedAt: String(o?.collectedAt || o?.updatedAt || ""),
        };
      }

      const collectedIds = new Set(Object.keys(apiMap));

      setOrders((prev) =>
        prev.map((o) => {
          const oid = getOrderId(o);
          if (!oid) return o;
          if (collectedIds.has(oid)) {
            return {
              ...o,
              isCollected: true,
              collectedAt: apiMap[oid].collectedAt || o?.collectedAt || "",
            };
          }
          return o;
        })
      );

      setCollectedMap((prev) => {
        const merged: Record<string, CollectedRecord> = { ...apiMap };
        for (const o of ordersRef.current) {
          const oid = getOrderId(o);
          if (!oid) continue;
          if (o?.isCollected && !merged[oid]) {
            merged[oid] = prev[oid] || {
              orderId: oid,
              badge: formatOrderBadge(o),
              amount: getOrderAmount(o),
              collectedAt: String(o?.collectedAt || o?.updatedAt || ""),
            };
          }
        }
        return merged;
      });
    } catch {
      // ignore summary sync error
    }
  }, [baseUrl]);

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
          cache: "no-store",
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data?.message || "অ্যাডমিন অর্ডার তালিকা আনা যায়নি।");
        }
        res = data;
      }

      const orderList = extractOrdersList(res);
      setOrders(orderList);

      setCollectedMap((prev) => {
        const merged: Record<string, CollectedRecord> = { ...prev };
        for (const o of orderList) {
          const oid = getOrderId(o);
          if (!oid) continue;
          if (o?.isCollected) {
            merged[oid] = {
              orderId: oid,
              badge: formatOrderBadge(o),
              amount: getOrderAmount(o),
              collectedAt: String(
                o?.collectedAt || prev[oid]?.collectedAt || o?.updatedAt || ""
              ),
            };
          }
        }
        return merged;
      });
    } catch (err: any) {
      setErrorMsg(err?.message || "অর্ডার লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, [apiAny, baseUrl]);

  useEffect(() => {
    setNow(new Date());
    (async () => {
      await loadAdminOrders();
      await syncCollectedFromApi();
    })();
  }, [loadAdminOrders, syncCollectedFromApi]);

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
      const amt = getOrderAmount(o);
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
        const response = await fetch(
          `${baseUrl}/orders/admin/${encodeURIComponent(orderId)}/status`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ status: nextStatus }),
          }
        );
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
      setSuccessMsg(`অর্ডারের স্ট্যাটাস ${nextStatus} করা হয়েছে।`);
    } catch (err: any) {
      setErrorMsg(err?.message || "স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।");
    } finally {
      setUpdatingId("");
    }
  }

  async function handleCollectRevenue(order: any) {
    const orderId = getOrderId(order);
    if (!orderId) return;

    const amount = getOrderAmount(order);
    const badge = formatOrderBadge(order);

    const alreadyCollected = Boolean(order?.isCollected || collectedMap[orderId]);
    if (alreadyCollected) {
      setSuccessMsg(`#${badge} — Collected করা হয়েছে · ${formatTk(amount)}`);
      return;
    }

    setCollectingId(orderId);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const token = getToken();
      const response = await fetch(
        `${baseUrl}/accounts/orders/${encodeURIComponent(orderId)}/collect`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ isCollected: true }),
        }
      );

      const json = await response.json().catch(() => ({}));
      if (!response.ok || json?.success === false) {
        throw new Error(
          json?.message || "Collected Revenue ডাটাবেসে সেভ করা যায়নি।"
        );
      }

      const collectedAt = String(
        json?.data?.collectedAt ||
          json?.data?.order?.collectedAt ||
          new Date().toISOString()
      );

      setOrders((prev) =>
        prev.map((o) =>
          getOrderId(o) === orderId
            ? { ...o, isCollected: true, collectedAt }
            : o
        )
      );

      setCollectedMap((prev) => ({
        ...prev,
        [orderId]: {
          orderId,
          badge,
          amount,
          collectedAt,
        },
      }));

      setSuccessMsg(
        `#${badge} — Collected করা হয়েছে · ${formatTk(amount)} (DB Synced)`
      );

      await syncCollectedFromApi();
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
        const response = await fetch(
          `${baseUrl}/orders/admin/${encodeURIComponent(orderId)}`,
          {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data?.message || "অর্ডার রিমুভ করা যায়নি।");
        }
      }

      setOrders((prev) => prev.filter((o) => getOrderId(o) !== orderId));
      setCollectedMap((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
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
            href="/admin/accounts"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-emerald-100 hover:bg-emerald-900 hover:text-amber-300 hover:shadow-md transition"
          >
            <span>💰 অ্যাকাউন্ট</span>
            <span className="text-[10px] text-amber-300/70">→</span>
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
            {formatTk(accountSummary.totalCollectedAccount)}
          </p>
          <p className="text-[10px] text-emerald-100/80">
            {accountSummary.collectedCount} টি অর্ডার যুক্ত হয়েছে (DB)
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
                href="/admin/accounts"
                className="rounded-xl border border-amber-400/40 bg-emerald-900 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 hover:shadow-md transition whitespace-nowrap"
              >
                অ্যাকাউন্ট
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
                ✦ WafiRan Admin Orders · DB Synced
              </p>
              <h1 className="mt-1 text-lg sm:text-2xl font-black tracking-tight">
                সব কাস্টমার অর্ডার ({filteredOrders.length})
              </h1>
              <p className="mt-1 text-xs text-emerald-100/85 leading-relaxed">
                ডেলিভারি শেষে টাকা হাতে পেলে Collected বাটনে ক্লিক করে ডাটাবেসে যুক্ত করুন।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  await loadAdminOrders();
                  await syncCollectedFromApi();
                }}
                className="flex-1 sm:flex-initial rounded-xl border border-amber-400/45 bg-emerald-950/75 px-3.5 py-2 text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 hover:shadow-md transition cursor-pointer"
              >
                ↻ রিফ্রেশ
              </button>
              <Link
                href="/admin/accounts"
                className="flex-1 sm:flex-initial text-center rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 hover:shadow-md transition"
              >
                অ্যাকাউন্ট →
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
                মোট: {formatTk(stats.todayAmount)}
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
                মোট: {formatTk(stats.monthAmount)}
              </p>
            </button>

            <div className="text-left rounded-2xl border border-amber-400/50 p-4 bg-gradient-to-br from-emerald-950 to-emerald-900 text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Collected Revenue (Account)
              </p>
              <p className="mt-1 text-xl sm:text-2xl font-black text-white">
                {formatTk(accountSummary.totalCollectedAccount)}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-emerald-100/85">
                যুক্ত হওয়া অর্ডার: {accountSummary.collectedCount} টি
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
                  { key: "ALL", label: "সব সময়" },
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
                const total = getOrderAmount(order);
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
                const isCollected = Boolean(
                  order?.isCollected || collectedMap[oid]
                );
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
                            মোট: {formatTk(total)}
                          </span>
                          {deliveryFee > 0 && (
                            <span className="text-[11px] font-semibold text-slate-500">
                              (ডেলিভারি: {formatTk(deliveryFee)})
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
                                ? "Collected করা হয়েছে"
                                : canCollect
                                  ? "টাকা হাতে পেলে অ্যাকাউন্টে যুক্ত করুন"
                                  : "আগে অর্ডার DELIVERED করুন"
                            }
                            className={`rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                              isCollected
                                ? "border-emerald-500 bg-emerald-100 text-emerald-950 cursor-default"
                                : canCollect
                                  ? "border-amber-500 bg-amber-400 text-emerald-950 hover:bg-amber-300 shadow-xs cursor-pointer"
                                  : "border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"
                            }`}
                          >
                            {collectingId === oid
                              ? "সেভ হচ্ছে..."
                              : isCollected
                                ? `✓ Collected করা হয়েছে · ${formatTk(total)}`
                                : `Collected Revenue · ${formatTk(total)}`}
                          </button>

                          <select
                            value={status}
                            disabled={updatingId === oid}
                            onChange={(e) =>
                              handleStatusChange(oid, e.target.value)
                            }
                            className="rounded-xl border border-emerald-950/20 bg-emerald-50/60 px-2.5 py-1.5 text-xs font-extrabold text-emerald-950 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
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
                            className="rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-extrabold text-red-700 hover:bg-red-600 hover:text-white transition cursor-pointer disabled:opacity-50"
                          >
                            {deletingId === oid ? "..." : "রিমুভ"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-700">
                      <div>
                        <span className="font-bold text-emerald-950">
                          কাস্টমার:{" "}
                        </span>
                        {customerName}
                      </div>
                      <div>
                        <span className="font-bold text-emerald-950">
                          ফোন:{" "}
                        </span>
                        {phone}
                      </div>
                      <div>
                        <span className="font-bold text-emerald-950">
                          ঠিকানা:{" "}
                        </span>
                        {district !== "-" ? `${district}, ` : ""}
                        {address}
                      </div>
                    </div>

                    {items.length > 0 && (
                      <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs space-y-1">
                        <p className="font-extrabold text-emerald-950">
                          পণ্যসমূহ ({items.length}):
                        </p>
                        <div className="divide-y divide-slate-200/60">
                          {items.map((item: any, i: number) => {
                            const itemName =
                              item?.name ||
                              item?.product?.name ||
                              `Item ${i + 1}`;
                            const qty = Number(item?.quantity ?? 1) || 1;
                            const price = Number(item?.price ?? 0) || 0;
                            return (
                              <div
                                key={item?.id || i}
                                className="py-1 flex items-center justify-between gap-2"
                              >
                                <span className="font-semibold text-slate-700">
                                  {itemName} × {qty}
                                </span>
                                <span className="font-bold text-emerald-950">
                                  {formatTk(price * qty)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}