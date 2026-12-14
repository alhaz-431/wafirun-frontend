"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  month: string;
  date: string;
}

const EXPENSE_STORAGE_KEY = "wafiran_admin_expenses_v1";

export default function AdminOverviewPage() {
  const apiAny = api as any;
  const [productCount, setProductCount] = useState(0);
  const [categoryCount, setCategoryCount] = useState(0);
  const [orders, setOrders] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(EXPENSE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setExpenses(parsed);
      }
    } catch {
      // ignore storage error
    }

    let active = true;

    async function loadOverviewData() {
      setLoading(true);
      try {
        const token = getToken();
        const baseUrl = (
          process.env.NEXT_PUBLIC_API_URL ||
          "https://wafiranbackend-1.onrender.com/api/v1"
        ).replace(/\/+$/, "");

        const [catRes, prodRes, ordRes] = await Promise.allSettled([
          api.getCategories(),
          api.getProducts(),
          typeof apiAny.getOrders === "function"
            ? apiAny.getOrders(token)
            : fetch(`${baseUrl}/orders`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
              }).then((r) => r.json()),
        ]);

        if (!active) return;

        if (catRes.status === "fulfilled") {
          const cats =
            (catRes.value as any)?.data?.categories ||
            (catRes.value as any)?.data?.data ||
            (Array.isArray((catRes.value as any)?.data)
              ? (catRes.value as any).data
              : []);
          setCategoryCount(Array.isArray(cats) ? cats.length : 0);
        }

        if (prodRes.status === "fulfilled") {
          const prods =
            (prodRes.value as any)?.data?.products ||
            (prodRes.value as any)?.data?.data ||
            (Array.isArray((prodRes.value as any)?.data)
              ? (prodRes.value as any).data
              : []);
          setProductCount(Array.isArray(prods) ? prods.length : 0);
        }

        if (ordRes.status === "fulfilled") {
          const ords =
            (ordRes.value as any)?.data?.orders ||
            (ordRes.value as any)?.data?.data ||
            (Array.isArray((ordRes.value as any)?.data)
              ? (ordRes.value as any).data
              : []);
          setOrders(Array.isArray(ords) ? ords : []);
        }
      } catch (err) {
        console.error("Failed to load overview:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOverviewData();

    return () => {
      active = false;
    };
  }, [apiAny]);

  const summary = useMemo(() => {
    const activeOrders = orders.filter(
      (o) => String(o?.status || "").toUpperCase() !== "CANCELLED"
    );

    const totalSales = activeOrders.reduce(
      (sum, o) => sum + Number(o?.totalAmount ?? o?.total ?? 0),
      0
    );

    const totalExpense = expenses.reduce(
      (sum, ex) => sum + Number(ex?.amount || 0),
      0
    );

    const netIncome = totalSales - totalExpense;

    const monthMap = new Map<
      string,
      { month: string; sales: number; expense: number; income: number }
    >();

    for (const o of activeOrders) {
      const mKey = String(
        o?.createdAt || o?.date || new Date().toISOString()
      ).slice(0, 7);
      const row = monthMap.get(mKey) || {
        month: mKey,
        sales: 0,
        expense: 0,
        income: 0,
      };
      row.sales += Number(o?.totalAmount ?? o?.total ?? 0);
      monthMap.set(mKey, row);
    }

    for (const ex of expenses) {
      const mKey = ex.month || ex.date?.slice(0, 7) || "Unknown";
      const row = monthMap.get(mKey) || {
        month: mKey,
        sales: 0,
        expense: 0,
        income: 0,
      };
      row.expense += Number(ex.amount || 0);
      monthMap.set(mKey, row);
    }

    const monthlySummary = Array.from(monthMap.values())
      .map((r) => ({ ...r, income: r.sales - r.expense }))
      .sort((a, b) => b.month.localeCompare(a.month));

    return {
      totalSales,
      totalExpense,
      netIncome,
      monthlySummary,
    };
  }, [orders, expenses]);

  return (
    <AdminShell
      title="ড্যাশবোর্ড ওভারভিউ"
      subtitle="স্টোরের সার্বিক হিসাব, অর্ডার ও সেটিংসের সংক্ষিপ্ত চিত্র"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div className="rounded-2xl border bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">মোট প্রোডাক্ট</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-950">
            {loading ? "..." : productCount}
          </p>
          <Link
            href="/admin/products"
            className="mt-2 inline-block text-xs font-bold text-emerald-800 hover:underline"
          >
            প্রোডাক্ট ও বিক্রি →
          </Link>
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">মোট বিক্রি</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-900">
            ৳{summary.totalSales}
          </p>
          <Link
            href="/admin/orders"
            className="mt-2 inline-block text-xs font-bold text-emerald-800 hover:underline"
          >
            অর্ডার ({orders.length}টি) →
          </Link>
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">মোট খরচ</p>
          <p className="mt-1 text-2xl font-extrabold text-red-700">
            ৳{summary.totalExpense}
          </p>
          <Link
            href="/admin/accounts"
            className="mt-2 inline-block text-xs font-bold text-emerald-800 hover:underline"
          >
            খরচ যুক্ত করুন →
          </Link>
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">মোট আয় (Net)</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            ৳{summary.netIncome}
          </p>
          <Link
            href="/admin/accounts"
            className="mt-2 inline-block text-xs font-bold text-emerald-800 hover:underline"
          >
            হিসাব-নিকাশ দেখুন →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-emerald-950">
              মাসিক পারফরম্যান্স
            </h2>
            <Link
              href="/admin/accounts"
              className="text-xs font-bold text-emerald-800 hover:underline"
            >
              বিস্তারিত হিসাব →
            </Link>
          </div>

          {summary.monthlySummary.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              এখনো কোনো মাসিক বিক্রি বা খরচের ডেটা নেই।
            </p>
          ) : (
            <div className="divide-y">
              {summary.monthlySummary.map((item) => (
                <div
                  key={item.month}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <span className="font-bold text-slate-800">{item.month}</span>
                  <div className="flex items-center gap-4 text-xs font-bold">
                    <span className="text-emerald-900">
                      বিক্রি: ৳{item.sales}
                    </span>
                    <span className="text-red-700">খরচ: ৳{item.expense}</span>
                    <span className="text-emerald-700">আয়: ৳{item.income}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border bg-white p-5 shadow-2xs space-y-3">
          <h2 className="text-base font-extrabold text-emerald-950">
            দ্রুত কন্ট্রোল প্যানেল
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <Link
              href="/admin/products"
              className="rounded-xl border px-4 py-3 text-xs font-bold text-slate-800 hover:bg-slate-50 transition"
            >
              প্রোডাক্ট যোগ ও কোনটা কত বিক্রি হয়েছে দেখুন
            </Link>
            <Link
              href="/admin/categories"
              className="rounded-xl border px-4 py-3 text-xs font-bold text-slate-800 hover:bg-slate-50 transition"
            >
              ক্যাটাগরি যোগ ও তালিকা ({categoryCount}টি)
            </Link>
            <Link
              href="/admin/orders"
              className="rounded-xl border px-4 py-3 text-xs font-bold text-slate-800 hover:bg-slate-50 transition"
            >
              কাস্টমার অর্ডার ও বর্তমান অবস্থা দেখুন
            </Link>
            <Link
              href="/admin/store-settings"
              className="rounded-xl border px-4 py-3 text-xs font-bold text-slate-800 hover:bg-slate-50 transition"
            >
              লোগো, ব্যানার ও ফুটার পরিবর্তন করুন
            </Link>
            <Link
              href="/admin/security"
              className="rounded-xl border px-4 py-3 text-xs font-bold text-slate-800 hover:bg-slate-50 transition"
            >
              পাসওয়ার্ড পরিবর্তন করুন
            </Link>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}