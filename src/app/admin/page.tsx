"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

interface CollectedOrder {
  id?: string;
  orderNo?: number | string;
  totalAmount?: number;
  total?: number;
  grandTotal?: number;
  collectedAt?: string;
  createdAt?: string;
}

interface ExpenseRecord {
  id: string;
  title: string;
  category?: string;
  amount: number;
  date: string;
}

const CATEGORIES_CHANNEL_NAME = "wafiran_categories_sync";

function getAmount(item: any): number {
  return Number(item?.totalAmount ?? item?.total ?? item?.grandTotal ?? 0) || 0;
}

function formatTk(amount: number): string {
  return `Tk ৳${(Number(amount) || 0).toLocaleString()}`;
}

function toMonthKey(raw?: string): string {
  if (!raw) return "Unknown";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 7) || "Unknown";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export default function AdminOverviewPage() {
  const apiAny = api as any;

  const [productCount, setProductCount] = useState(0);
  const [categoryCount, setCategoryCount] = useState(0);
  const [orders, setOrders] = useState<any[]>([]);
  const [collectedOrders, setCollectedOrders] = useState<CollectedOrder[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const baseUrl = (
    process.env.NEXT_PUBLIC_API_URL ||
    "https://wafiranbackend-1.onrender.com/api/v1"
  ).replace(/\/+$/, "");

  const loadOverviewData = useCallback(
    async (isBackground = false) => {
      if (isBackground) setSyncing(true);
      else setLoading(true);

      try {
        const token = getToken();
        const authHeaders: Record<string, string> = token
          ? { Authorization: `Bearer ${token}` }
          : {};

        const [catRes, prodRes, ordRes, accRes] = await Promise.allSettled([
          typeof apiAny.getCategories === "function"
            ? apiAny.getCategories({ cache: "no-store" })
            : fetch(`${baseUrl}/categories`, {
                cache: "no-store",
                headers: authHeaders,
              }).then((r) => r.json()),
          typeof apiAny.getProducts === "function"
            ? apiAny.getProducts({ cache: "no-store" })
            : fetch(`${baseUrl}/products`, {
                cache: "no-store",
                headers: authHeaders,
              }).then((r) => r.json()),
          typeof apiAny.getAdminOrders === "function"
            ? apiAny.getAdminOrders(token)
            : fetch(`${baseUrl}/orders/admin/all`, {
                cache: "no-store",
                headers: authHeaders,
              }).then((r) => r.json()),
          fetch(`${baseUrl}/accounts/summary?month=ALL`, {
            cache: "no-store",
            headers: {
              "Content-Type": "application/json",
              ...authHeaders,
            },
          }).then((r) => r.json()),
        ]);

        if (catRes.status === "fulfilled") {
          const v: any = catRes.value;
          const cats =
            v?.data?.categories ||
            v?.data?.data ||
            v?.categories ||
            (Array.isArray(v?.data) ? v.data : []);
          setCategoryCount(Array.isArray(cats) ? cats.length : 0);
        }

        if (prodRes.status === "fulfilled") {
          const v: any = prodRes.value;
          const prods =
            v?.data?.products ||
            v?.data?.data ||
            v?.products ||
            (Array.isArray(v?.data) ? v.data : []);
          setProductCount(Array.isArray(prods) ? prods.length : 0);
        }

        if (ordRes.status === "fulfilled") {
          const v: any = ordRes.value;
          const ords =
            v?.data?.orders ||
            v?.data?.data ||
            v?.orders ||
            (Array.isArray(v?.data) ? v.data : []);
          setOrders(Array.isArray(ords) ? ords : []);
        }

        if (accRes.status === "fulfilled") {
          const v: any = accRes.value;
          if (v?.success !== false && v?.data) {
            setCollectedOrders(
              Array.isArray(v.data.collectedOrders) ? v.data.collectedOrders : []
            );
            setExpenses(
              Array.isArray(v.data.expenses) ? v.data.expenses : []
            );
          }
        }
      } catch (err) {
        console.error("Failed to load overview:", err);
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [apiAny, baseUrl]
  );

  useEffect(() => {
    loadOverviewData(false);

    const handleSync = () => loadOverviewData(true);
    window.addEventListener("wafiran:categories-updated", handleSync);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(CATEGORIES_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event?.data === "updated") handleSync();
      };
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") handleSync();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("wafiran:categories-updated", handleSync);
      document.removeEventListener("visibilitychange", handleVisibility);
      bc?.close();
    };
  }, [loadOverviewData]);

  const summary = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => String(o?.status || "").toUpperCase() !== "CANCELLED"
    );

    const pipelineSales = activeOrders.reduce((s, o) => s + getAmount(o), 0);
    const collectedRevenue = collectedOrders.reduce(
      (s, o) => s + getAmount(o),
      0
    );
    const totalExpense = expenses.reduce(
      (s, ex) => s + (Number(ex?.amount) || 0),
      0
    );
    const netIncome = collectedRevenue - totalExpense;

    const monthMap = new Map<
      string,
      { month: string; collected: number; expense: number; net: number }
    >();

    for (const o of collectedOrders) {
      const mKey = toMonthKey(o?.collectedAt || o?.createdAt);
      const row = monthMap.get(mKey) || {
        month: mKey,
        collected: 0,
        expense: 0,
        net: 0,
      };
      row.collected += getAmount(o);
      monthMap.set(mKey, row);
    }

    for (const ex of expenses) {
      const mKey = toMonthKey(ex?.date);
      const row = monthMap.get(mKey) || {
        month: mKey,
        collected: 0,
        expense: 0,
        net: 0,
      };
      row.expense += Number(ex?.amount) || 0;
      monthMap.set(mKey, row);
    }

    const monthlySummary = Array.from(monthMap.values())
      .map((r) => ({ ...r, net: r.collected - r.expense }))
      .sort((a, b) => b.month.localeCompare(a.month));

    return {
      pipelineSales,
      collectedRevenue,
      totalExpense,
      netIncome,
      collectedCount: collectedOrders.length,
      monthlySummary,
    };
  }, [orders, collectedOrders, expenses]);

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  return (
    <AdminShell
      title="WafiRan Admin Home"
      subtitle="DB-synced revenue, expenses, orders & storefront controls"
    >
      <div className="space-y-6">
        {/* Hero Welcome Banner */}
        <section className="rounded-3xl border border-amber-400/45 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-5 sm:p-7 text-white shadow-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
              ✦ WafiRan Control Center · Live DB Sync
            </p>
            <h1 className="text-xl sm:text-3xl font-black tracking-tight">
              স্বাগতম, অ্যাডমিন
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/85 max-w-2xl">
              এখানে শুধু ডাটাবেসে সংরক্ষিত Collected Revenue, খরচ এবং লাইভ অর্ডার/ক্যাটাগরি
              স্ট্যাটাস দেখানো হয়—কোনো পুরনো লোকাল ক্যাশ যুক্ত করা হয় না।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => loadOverviewData(true)}
              disabled={syncing}
              className="rounded-xl border border-amber-400/50 bg-emerald-950/80 px-4 py-2.5 text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer disabled:opacity-60"
            >
              {syncing ? "সিঙ্ক হচ্ছে..." : "↻ লাইভ সিঙ্ক"}
            </button>
            <Link
              href="/admin/orders"
              className="rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
            >
              অর্ডার পরিচালনা →
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
            >
              স্টোর ফ্রন্ট ↗
            </Link>
          </div>
        </section>

        {/* 4 Primary KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-br from-emerald-950 to-emerald-900 p-5 text-white shadow-md">
            <p className="text-xs font-bold text-amber-300">
              Collected Revenue (DB)
            </p>
            <p className="mt-1.5 text-2xl font-black">
              {loading ? "..." : formatTk(summary.collectedRevenue)}
            </p>
            <p className="mt-1 text-[11px] text-emerald-100/80">
              {summary.collectedCount} টি অর্ডার কালেক্টেড · Pipeline:{" "}
              {formatTk(summary.pipelineSales)}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">মোট খরচ (DB)</p>
            <p className="mt-1.5 text-2xl font-black text-red-700">
              {loading ? "..." : formatTk(summary.totalExpense)}
            </p>
            <Link
              href="/admin/accounts"
              className="mt-2 inline-block text-xs font-bold text-emerald-800 hover:underline"
            >
              খরচ ও হিসাব দেখুন →
            </Link>
          </div>

          <div className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">নেট আয় (Net)</p>
            <p
              className={`mt-1.5 text-2xl font-black ${
                summary.netIncome >= 0 ? "text-emerald-700" : "text-red-700"
              }`}
            >
              {loading ? "..." : formatTk(summary.netIncome)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Collected − Expense
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">
              ক্যাটালগ ও অর্ডার
            </p>
            <p className="mt-1.5 text-2xl font-black text-emerald-950">
              {loading ? "..." : `${orders.length} অর্ডার`}
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              {productCount} প্রোডাক্ট · {categoryCount} ক্যাটাগরি
            </p>
          </div>
        </section>

        {/* Monthly Breakdown + Recent Orders + Quick Actions */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-emerald-950">
                  মাসিক Collected vs Expense
                </h2>
                <Link
                  href="/admin/accounts"
                  className="text-xs font-bold text-emerald-800 hover:underline"
                >
                  বিস্তারিত →
                </Link>
              </div>

              {loading ? (
                <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                  হিসাব লোড হচ্ছে...
                </p>
              ) : summary.monthlySummary.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                  এখনো কোনো Collected বা Expense রেকর্ড DB-তে নেই।
                </p>
              ) : (
                <div className="divide-y">
                  {summary.monthlySummary.map((item) => (
                    <div
                      key={item.month}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <span className="font-bold text-slate-800">
                        {item.month}
                      </span>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                        <span className="text-emerald-900">
                          Collected: {formatTk(item.collected)}
                        </span>
                        <span className="text-red-700">
                          খরচ: {formatTk(item.expense)}
                        </span>
                        <span
                          className={
                            item.net >= 0 ? "text-emerald-700" : "text-red-700"
                          }
                        >
                          নেট: {formatTk(item.net)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-emerald-950">
                  সাম্প্রতিক অর্ডার
                </h2>
                <Link
                  href="/admin/orders"
                  className="text-xs font-bold text-emerald-800 hover:underline"
                >
                  সব দেখুন →
                </Link>
              </div>

              {recentOrders.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                  কোনো সাম্প্রতিক অর্ডার নেই।
                </p>
              ) : (
                <div className="divide-y">
                  {recentOrders.map((ord, idx) => {
                    const id = String(ord?.id ?? ord?._id ?? idx);
                    const badge = ord?.orderNo
                      ? `WR-${String(ord.orderNo).padStart(4, "0")}`
                      : id.slice(-6);
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-3 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-black text-emerald-950">
                            #{badge}
                          </span>
                          <span className="ml-2 text-slate-600">
                            {ord?.customerName || "Customer"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-900">
                            {ord?.status || "PENDING"}
                          </span>
                          <span className="font-black text-emerald-950">
                            {formatTk(getAmount(ord))}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-sm space-y-3 h-fit">
            <h2 className="text-base font-extrabold text-emerald-950">
              দ্রুত কন্ট্রোল প্যানেল
            </h2>
            <div className="grid grid-cols-1 gap-2.5">
              <Link
                href="/admin/products"
                className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-800 hover:border-amber-400 hover:bg-amber-50/40 transition"
              >
                📦 প্রোডাক্ট যোগ ও স্টক ম্যানেজমেন্ট ({productCount})
              </Link>
              <Link
                href="/admin/categories"
                className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-800 hover:border-amber-400 hover:bg-amber-50/40 transition"
              >
                🏷️ ক্যাটাগরি যোগ ও সিঙ্ক ({categoryCount})
              </Link>
              <Link
                href="/admin/orders"
                className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-800 hover:border-amber-400 hover:bg-amber-50/40 transition"
              >
                🧾 কাস্টমার অর্ডার ও Revenue Collect ({orders.length})
              </Link>
              <Link
                href="/admin/accounts"
                className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-800 hover:border-amber-400 hover:bg-amber-50/40 transition"
              >
                💰 হিসাব-নিকাশ, খরচ ও লেজার
              </Link>
              <Link
                href="/admin/store-settings"
                className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-800 hover:border-amber-400 hover:bg-amber-50/40 transition"
              >
                🎨 লোগো, ব্যানার ও ফুটার সেটিংস
              </Link>
              <Link
                href="/admin/security"
                className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-800 hover:border-amber-400 hover:bg-amber-50/40 transition"
              >
                🔐 পাসওয়ার্ড ও সিকিউরিটি
              </Link>
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}