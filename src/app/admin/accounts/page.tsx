"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

interface ExpenseRecord {
  id: string;
  title: string;
  category: string;
  amount: number;
  month: string; // YYYY-MM
  date: string; // YYYY-MM-DD
}

interface CollectedRecord {
  orderId: string;
  badge: string;
  amount: number;
  collectedAt: string;
}

const EXPENSE_STORAGE_KEY = "wafiran_admin_expenses_v1";
const COLLECTED_STORAGE_KEY = "wafiran_collected_revenue_orders_v1";

function formatMonthKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
}

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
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

function formatDateTimeBn(isoOrDate: string | Date | null): string {
  if (!isoOrDate) return "-";
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  try {
    return d.toLocaleString("bn-BD", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return d.toLocaleString();
  }
}

export default function AdminAccountsPage() {
  const apiAny = api as any;

  const [orders, setOrders] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [collectedMap, setCollectedMap] = useState<
    Record<string, CollectedRecord>
  >({});
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [fallbackMonth, setFallbackMonth] = useState("");
  const [todayKey, setTodayKey] = useState("");
  const [year, setYear] = useState<number>(2026);
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>("ALL");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("কুরিয়ার");
  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const syncCollectedFromStorage = useCallback(() => {
    try {
      const savedCollected = localStorage.getItem(COLLECTED_STORAGE_KEY);
      if (savedCollected) {
        const parsed = JSON.parse(savedCollected);
        if (parsed && typeof parsed === "object") {
          setCollectedMap(parsed);
        }
      }
    } catch {
      // ignore storage error
    }
  }, []);

  useEffect(() => {
    const clientNow = new Date();
    const currentMonth = formatMonthKey(clientNow);
    const currentToday = formatDateKey(clientNow);

    setFallbackMonth(currentMonth);
    setTodayKey(currentToday);
    setYear(clientNow.getFullYear());
    setMonth((prev) => prev || currentMonth);
    setExpenseDate((prev) => prev || currentToday);

    try {
      const savedExpenses = localStorage.getItem(EXPENSE_STORAGE_KEY);
      if (savedExpenses) {
        const parsed = JSON.parse(savedExpenses);
        if (Array.isArray(parsed)) {
          const normalized = parsed.map((item: any, idx: number) => ({
            id: String(item?.id ?? `${clientNow.getTime()}-${idx}`),
            title: String(item?.title ?? "খরচ"),
            category: String(item?.category ?? "অন্যান্য"),
            amount: Number(item?.amount ?? 0) || 0,
            month: String(item?.month ?? currentMonth),
            date: String(item?.date ?? currentToday),
          }));
          setExpenses(normalized);
        }
      }
    } catch {
      // ignore storage error
    }

    syncCollectedFromStorage();

    function handleStorageChange(e: StorageEvent) {
      if (e.key === COLLECTED_STORAGE_KEY) {
        syncCollectedFromStorage();
      }
    }
    window.addEventListener("storage", handleStorageChange);

    async function fetchOrders() {
      setLoadingOrders(true);
      try {
        const token = getToken();
        const baseUrl = (
          process.env.NEXT_PUBLIC_API_URL ||
          "https://wafiranbackend-1.onrender.com/api/v1"
        ).replace(/\/+$/, "");

        let res: any;
        if (typeof apiAny.getAdminOrders === "function") {
          res = await apiAny.getAdminOrders(token);
        } else if (typeof apiAny.getOrders === "function") {
          res = await apiAny.getOrders(token);
        } else {
          const response = await fetch(`${baseUrl}/orders/admin/all`, {
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          });
          res = await response.json().catch(() => ({}));
        }

        const list =
          res?.data?.orders ||
          res?.data?.data ||
          res?.orders ||
          (Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
        setOrders(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error("Failed to fetch orders for accounts:", err);
      } finally {
        setLoadingOrders(false);
      }
    }

    fetchOrders();
    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [apiAny, syncCollectedFromStorage]);

  function persistExpenses(nextList: ExpenseRecord[]) {
    setExpenses(nextList);
    try {
      localStorage.setItem(EXPENSE_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // ignore storage error
    }
  }

  function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    const numericAmount = Number(amount);
    if (!title.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setMsg({
        type: "err",
        text: "সঠিক খরচের বিবরণ এবং টাকার পরিমাণ দিন।",
      });
      return;
    }

    const nowStamp = new Date();
    const activeDate = expenseDate || todayKey || formatDateKey(nowStamp);
    const activeMonth =
      month || activeDate.slice(0, 7) || fallbackMonth || formatMonthKey(nowStamp);

    const record: ExpenseRecord = {
      id: String(nowStamp.getTime()),
      title: title.trim(),
      category: category.trim() || "অন্যান্য",
      amount: numericAmount,
      month: activeMonth,
      date: activeDate,
    };

    persistExpenses([record, ...expenses]);
    setTitle("");
    setAmount("");
    setMsg({ type: "ok", text: "নতুন খরচ সফলভাবে যুক্ত হয়েছে।" });
  }

  function handleDeleteExpense(id: string) {
    const filtered = expenses.filter((item) => item.id !== id);
    persistExpenses(filtered);
    setMsg({ type: "ok", text: "খরচের এন্ট্রি মুছে ফেলা হয়েছে।" });
  }

  const accountsSummary = useMemo(() => {
    const orderById = new Map<string, any>();
    for (const o of orders) {
      const oid = getOrderId(o);
      if (oid) orderById.set(oid, o);
    }

    const activeToday = todayKey;
    const activeCurrentMonth = fallbackMonth;

    const allCollectedEntries = Object.values(collectedMap)
      .map((rec) => {
        const matchedOrder = orderById.get(rec.orderId);
        const amt =
          Number(
            matchedOrder?.totalAmount ??
              matchedOrder?.total ??
              matchedOrder?.grandTotal ??
              rec.amount
          ) || 0;
        const collectedAt = rec.collectedAt || "";
        const dt = collectedAt ? new Date(collectedAt) : null;
        const dateKey =
          dt && !Number.isNaN(dt.getTime()) ? formatDateKey(dt) : activeToday;
        const monthKey = dateKey ? dateKey.slice(0, 7) : activeCurrentMonth;

        return {
          orderId: rec.orderId,
          badge: matchedOrder
            ? formatOrderBadge(matchedOrder)
            : rec.badge || "ORDER",
          customerName:
            matchedOrder?.customerName ||
            matchedOrder?.user?.name ||
            "Customer",
          phone: matchedOrder?.phone || matchedOrder?.user?.phone || "-",
          amount: amt,
          collectedAt,
          dateKey,
          monthKey,
        };
      })
      .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));

    const normalizedExpenses = expenses.map((ex) => {
      const dKey = ex.date || activeToday;
      const mKey =
        ex.month || (dKey ? dKey.slice(0, 7) : "") || activeCurrentMonth;
      return {
        ...ex,
        category: ex.category || "অন্যান্য",
        date: dKey,
        month: mKey,
        amount: Number(ex.amount || 0) || 0,
      };
    });

    const filteredCollected =
      selectedMonthFilter === "ALL"
        ? allCollectedEntries
        : allCollectedEntries.filter((c) => c.monthKey === selectedMonthFilter);

    const filteredExpenses =
      selectedMonthFilter === "ALL"
        ? normalizedExpenses
        : normalizedExpenses.filter((e) => e.month === selectedMonthFilter);

    const totalCollectedRevenue = filteredCollected.reduce(
      (sum, item) => sum + item.amount,
      0
    );
    const totalExpense = filteredExpenses.reduce(
      (sum, ex) => sum + ex.amount,
      0
    );
    const netIncome = totalCollectedRevenue - totalExpense;

    const todayRevenue = activeToday
      ? allCollectedEntries
          .filter((item) => item.dateKey === activeToday)
          .reduce((sum, item) => sum + item.amount, 0)
      : 0;
    const todayExpense = activeToday
      ? normalizedExpenses
          .filter((ex) => ex.date === activeToday)
          .reduce((sum, ex) => sum + ex.amount, 0)
      : 0;
    const todayNet = todayRevenue - todayExpense;

    const monthRevenue = activeCurrentMonth
      ? allCollectedEntries
          .filter((item) => item.monthKey === activeCurrentMonth)
          .reduce((sum, item) => sum + item.amount, 0)
      : 0;
    const monthExpense = activeCurrentMonth
      ? normalizedExpenses
          .filter((ex) => ex.month === activeCurrentMonth)
          .reduce((sum, ex) => sum + ex.amount, 0)
      : 0;
    const monthNet = monthRevenue - monthExpense;

    const categoryMap = new Map<
      string,
      { category: string; amount: number; count: number }
    >();
    for (const ex of filteredExpenses) {
      const cat = ex.category || "অন্যান্য";
      const cur = categoryMap.get(cat) || { category: cat, amount: 0, count: 0 };
      cur.amount += ex.amount;
      cur.count += 1;
      categoryMap.set(cat, cur);
    }
    const categoryRows = Array.from(categoryMap.values()).sort(
      (a, b) => b.amount - a.amount
    );

    const dailyMap = new Map<
      string,
      {
        date: string;
        revenue: number;
        expense: number;
        net: number;
        ordersCount: number;
      }
    >();

    for (const c of filteredCollected) {
      if (!c.dateKey) continue;
      const row = dailyMap.get(c.dateKey) || {
        date: c.dateKey,
        revenue: 0,
        expense: 0,
        net: 0,
        ordersCount: 0,
      };
      row.revenue += c.amount;
      row.ordersCount += 1;
      dailyMap.set(c.dateKey, row);
    }

    for (const ex of filteredExpenses) {
      if (!ex.date) continue;
      const row = dailyMap.get(ex.date) || {
        date: ex.date,
        revenue: 0,
        expense: 0,
        net: 0,
        ordersCount: 0,
      };
      row.expense += ex.amount;
      dailyMap.set(ex.date, row);
    }

    const dailyRows = Array.from(dailyMap.values())
      .map((r) => ({
        ...r,
        net: r.revenue - r.expense,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));

    const monthSet = new Set<string>();
    if (activeCurrentMonth) monthSet.add(activeCurrentMonth);

    const monthLedgerMap = new Map<
      string,
      { month: string; revenue: number; expense: number; net: number }
    >();

    for (const c of allCollectedEntries) {
      if (!c.monthKey) continue;
      monthSet.add(c.monthKey);
      const row = monthLedgerMap.get(c.monthKey) || {
        month: c.monthKey,
        revenue: 0,
        expense: 0,
        net: 0,
      };
      row.revenue += c.amount;
      monthLedgerMap.set(c.monthKey, row);
    }

    for (const ex of normalizedExpenses) {
      if (!ex.month) continue;
      monthSet.add(ex.month);
      const row = monthLedgerMap.get(ex.month) || {
        month: ex.month,
        revenue: 0,
        expense: 0,
        net: 0,
      };
      row.expense += ex.amount;
      monthLedgerMap.set(ex.month, row);
    }

    const monthlyRows = Array.from(monthLedgerMap.values())
      .map((entry) => ({
        ...entry,
        net: entry.revenue - entry.expense,
      }))
      .sort((a, b) => b.month.localeCompare(a.month));

    const availableMonths = Array.from(monthSet).sort((a, b) =>
      b.localeCompare(a)
    );

    return {
      collectedEntries: filteredCollected,
      filteredExpenses,
      totalCollectedRevenue,
      totalExpense,
      netIncome,
      todayRevenue,
      todayExpense,
      todayNet,
      monthRevenue,
      monthExpense,
      monthNet,
      categoryRows,
      dailyRows,
      monthlyRows,
      availableMonths,
    };
  }, [orders, expenses, collectedMap, todayKey, fallbackMonth, selectedMonthFilter]);

  return (
    <AdminShell
      title="অ্যাকাউন্ট ও হিসাব-নিকাশ"
      subtitle="প্রোডাক্ট বিক্রি (Collected Revenue), খরচ, দৈনিক ও মাসিক আয়"
    >
      <div className="space-y-6">
        {/* Top Banner & Month Filter */}
        <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-4 sm:p-6 text-white shadow-lg hover:shadow-xl transition flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
              ✦ WafiRan Account & Profit Ledger
            </p>
            <h1 className="mt-1 text-lg sm:text-2xl font-black tracking-tight">
              হিসাব-নিকাশ, খরচ ও নিট আয়
            </h1>
            <p className="mt-1 text-xs text-emerald-100/85 leading-relaxed">
              Collected Revenue থেকে মোট খরচ বাদ দিয়ে দিন ও মাস শেষে প্রকৃত আয় একনজরে দেখুন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedMonthFilter}
              onChange={(e) => setSelectedMonthFilter(e.target.value)}
              aria-label="মাস অনুযায়ী হিসাব ফিল্টার করুন"
              className="rounded-xl border border-amber-400/45 bg-emerald-950 px-3 py-2 text-xs font-extrabold text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
            >
              <option value="ALL">সব মাস (All Months)</option>
              {accountsSummary.availableMonths.map((mKey) => (
                <option key={mKey} value={mKey}>
                  মাস: {mKey}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={syncCollectedFromStorage}
              className="rounded-xl border border-amber-400/45 bg-emerald-950/75 px-3.5 py-2 text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 hover:shadow-md transition cursor-pointer"
            >
              ↻ সিঙ্ক
            </button>

            <Link
              href="/admin/orders"
              className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 hover:shadow-md transition"
            >
              অর্ডার পেজ →
            </Link>
          </div>
        </div>

        {msg && (
          <div
            className={`rounded-xl border p-3 text-xs font-bold shadow-2xs flex items-center justify-between gap-2 ${
              msg.type === "ok"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <span>{msg.text}</span>
            <button
              type="button"
              onClick={() => setMsg(null)}
              className="font-black cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* 1. Separate Totals */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-br from-emerald-950 to-emerald-900 p-5 text-white shadow-md hover:shadow-xl hover:-translate-y-0.5 transition">
            <p className="text-xs font-bold text-amber-300">
              ১. প্রোডাক্ট বিক্রি থেকে মোট টাকা (Collected Revenue)
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-black text-white">
              ৳{accountsSummary.totalCollectedRevenue.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-emerald-100/80">
              {accountsSummary.collectedEntries.length} টি সফল কালেকশন অর্ডার
            </p>
          </div>

          <div className="rounded-2xl border border-red-200/80 bg-white p-5 shadow-md hover:shadow-xl hover:border-red-300 hover:-translate-y-0.5 transition">
            <p className="text-xs font-bold text-red-700">
              ২. সর্বমোট খরচ (Total Expense)
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-black text-red-700">
              ৳{accountsSummary.totalExpense.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {accountsSummary.filteredExpenses.length} টি খরচের এন্ট্রি
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:shadow-xl hover:border-amber-400/75 hover:-translate-y-0.5 transition">
            <p className="text-xs font-bold text-emerald-950">
              ৩. একসাথে হিসাব করে মোট আয় (Net Income)
            </p>
            <p
              className={`mt-1.5 text-2xl sm:text-3xl font-black ${
                accountsSummary.netIncome >= 0
                  ? "text-emerald-700"
                  : "text-red-700"
              }`}
            >
              ৳{accountsSummary.netIncome.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Collected Revenue − মোট খরচ
            </p>
          </div>
        </div>

        {/* 2. Daily & Current Month Quick Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md hover:shadow-xl hover:border-amber-400/70 transition space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-emerald-950">
                সারাদিনের হিসাব ({todayKey || "আজ"})
              </h2>
              <span className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-950">
                Daily
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-emerald-50/80 p-3 border border-emerald-200/60">
                <span className="block text-slate-500">আজকের Revenue</span>
                <span className="mt-0.5 block text-sm font-black text-emerald-900">
                  ৳{accountsSummary.todayRevenue.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-red-50/70 p-3 border border-red-200/60">
                <span className="block text-slate-500">আজকের খরচ</span>
                <span className="mt-0.5 block text-sm font-black text-red-700">
                  ৳{accountsSummary.todayExpense.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                <span className="block text-slate-500">দিন শেষে আয়</span>
                <span
                  className={`mt-0.5 block text-sm font-black ${
                    accountsSummary.todayNet >= 0
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  ৳{accountsSummary.todayNet.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md hover:shadow-xl hover:border-amber-400/70 transition space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-emerald-950">
                চলতি মাসের হিসাব ({fallbackMonth || "এই মাস"})
              </h2>
              <span className="rounded-lg bg-emerald-950 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-300">
                Monthly
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-emerald-50/80 p-3 border border-emerald-200/60">
                <span className="block text-slate-500">মাসিক Revenue</span>
                <span className="mt-0.5 block text-sm font-black text-emerald-900">
                  ৳{accountsSummary.monthRevenue.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-red-50/70 p-3 border border-red-200/60">
                <span className="block text-slate-500">মাসিক খরচ</span>
                <span className="mt-0.5 block text-sm font-black text-red-700">
                  ৳{accountsSummary.monthExpense.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                <span className="block text-slate-500">মাস শেষে আয়</span>
                <span
                  className={`mt-0.5 block text-sm font-black ${
                    accountsSummary.monthNet >= 0
                      ? "text-emerald-700"
                      : "text-red-700"
                  }`}
                >
                  ৳{accountsSummary.monthNet.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Collected Revenue Orders List */}
        <div className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:shadow-xl hover:border-amber-400/70 transition space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-emerald-950">
              Collected Revenue তালিকা (কোন অর্ডার থেকে কত টাকা ও কবে এসেছে)
            </h2>
            <span className="rounded-xl bg-emerald-950 px-3 py-1 text-xs font-black text-amber-300">
              মোট: ৳{accountsSummary.totalCollectedRevenue.toLocaleString()}
            </span>
          </div>

          {loadingOrders && accountsSummary.collectedEntries.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              অর্ডার তথ্য লোড হচ্ছে...
            </p>
          ) : accountsSummary.collectedEntries.length === 0 ? (
            <p className="rounded-xl bg-amber-50/70 border border-amber-200/70 p-4 text-xs text-slate-700">
              এই ফিল্টারে কোনো Collected Revenue পাওয়া যায়নি।{" "}
              <Link
                href="/admin/orders"
                className="font-extrabold text-emerald-900 underline"
              >
                অর্ডার পেজে গিয়ে
              </Link>{" "}
              DELIVERED অর্ডারে <strong>Collected Revenue</strong> বাটনে ক্লিক করলে এখানে যুক্ত হবে।
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {accountsSummary.collectedEntries.map((item) => (
                <div
                  key={item.orderId}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3 text-xs sm:text-sm"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-emerald-950 px-2.5 py-0.5 text-xs font-black text-amber-300">
                        #{item.badge}
                      </span>
                      <span className="font-bold text-emerald-950">
                        {item.customerName}
                      </span>
                      {item.phone !== "-" && (
                        <span className="text-xs text-slate-500">
                          ({item.phone})
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      🕒 তারিখ ও সময়: {formatDateTimeBn(item.collectedAt)}
                    </p>
                  </div>

                  <span className="text-sm font-black text-emerald-700 shrink-0">
                    +৳{item.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. Add Expense + Expense List + Category Summary */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddExpense}
            className="lg:col-span-5 rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:shadow-xl hover:border-amber-400/70 transition space-y-3.5"
          >
            <h2 className="text-base font-extrabold text-emerald-950">
              নতুন খরচ যুক্ত করুন
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                খরচের খাত
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm font-semibold text-emerald-950 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
              >
                <option value="কুরিয়ার">কুরিয়ার</option>
                <option value="প্যাকেজিং">প্যাকেজিং</option>
                <option value="অ্যাড / মার্কেটিং">অ্যাড / মার্কেটিং</option>
                <option value="প্রোডাক্ট সোর্সিং">প্রোডাক্ট সোর্সিং</option>
                <option value="অন্যান্য">অন্যান্য</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                খরচের বিবরণ *
              </label>
              <input
                type="text"
                required
                placeholder="যেমন: পাঠাও ডেলিভারি, বক্স ও টেপ, ফেসবুক অ্যাড"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  টাকার পরিমাণ *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  তারিখ
                </label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setExpenseDate(nextDate);
                    if (nextDate.length >= 7) {
                      setMonth(nextDate.slice(0, 7));
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  মাস
                </label>
                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 py-2.5 text-sm font-black text-emerald-950 shadow-xs hover:brightness-105 hover:shadow-md transition cursor-pointer"
            >
              খরচ যুক্ত করুন
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:shadow-xl hover:border-amber-400/70 transition space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-emerald-950">
                খরচের লিস্ট ({accountsSummary.filteredExpenses.length})
              </h2>
              <span className="rounded-xl bg-red-50 border border-red-200 px-3 py-1 text-xs font-black text-red-700">
                মোট খরচ: ৳{accountsSummary.totalExpense.toLocaleString()}
              </span>
            </div>

            {accountsSummary.categoryRows.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {accountsSummary.categoryRows.map((catRow) => (
                  <span
                    key={catRow.category}
                    className="rounded-xl border border-emerald-950/15 bg-emerald-950/[0.04] px-3 py-1.5 text-xs font-bold text-emerald-950"
                  >
                    {catRow.category}:{" "}
                    <span className="font-black text-red-700">
                      ৳{catRow.amount.toLocaleString()}
                    </span>{" "}
                    <span className="text-[10px] text-slate-500">
                      ({catRow.count})
                    </span>
                  </span>
                ))}
              </div>
            )}

            {accountsSummary.filteredExpenses.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                এই ফিল্টারে কোনো খরচ যুক্ত করা হয়নি।
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {accountsSummary.filteredExpenses.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-950">
                          {ex.category}
                        </span>
                        <p className="font-bold text-slate-800">{ex.title}</p>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        মাস: {ex.month} • তারিখ: {ex.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-extrabold text-red-700">
                        -৳{ex.amount.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(ex.id)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition cursor-pointer"
                      >
                        মুছুন
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 5. Daily Ledger Table */}
        <div className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:shadow-xl hover:border-amber-400/70 transition space-y-3">
          <h2 className="text-base font-extrabold text-emerald-950">
            দৈনিক হিসাবের তালিকা (দিন-প্রতি-দিন Revenue, খরচ ও দিন শেষে আয়)
          </h2>

          {accountsSummary.dailyRows.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              এখনো কোনো দৈনিক হিসাব তৈরি হয়নি।
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4">তারিখ</th>
                    <th className="py-2.5 pr-4">Collected Revenue</th>
                    <th className="py-2.5 pr-4">মোট খরচ</th>
                    <th className="py-2.5">দিন শেষে আয় (Net)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accountsSummary.dailyRows.map((dRow) => (
                    <tr key={dRow.date} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-bold text-emerald-950">
                        {dRow.date}
                      </td>
                      <td className="py-3 pr-4 font-bold text-emerald-700">
                        ৳{dRow.revenue.toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 font-bold text-red-700">
                        ৳{dRow.expense.toLocaleString()}
                      </td>
                      <td
                        className={`py-3 font-black ${
                          dRow.net >= 0 ? "text-emerald-800" : "text-red-700"
                        }`}
                      >
                        ৳{dRow.net.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 6. Monthly Ledger Table */}
        <div className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:shadow-xl hover:border-amber-400/70 transition space-y-3">
          <h2 className="text-base font-extrabold text-emerald-950">
            মাসিক হিসাবের তালিকা (মাস-প্রতি-মাস Revenue, খরচ ও মাস শেষে আয়)
          </h2>

          {accountsSummary.monthlyRows.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              এখনো কোনো মাসিক হিসাব তৈরি হয়নি।
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4">মাস</th>
                    <th className="py-2.5 pr-4">মাসিক Collected Revenue</th>
                    <th className="py-2.5 pr-4">মাসিক খরচ</th>
                    <th className="py-2.5">মাস শেষে আয় (Net)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accountsSummary.monthlyRows.map((row) => (
                    <tr key={row.month} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-bold text-slate-800">
                        {row.month}
                      </td>
                      <td className="py-3 pr-4 font-bold text-emerald-900">
                        ৳{row.revenue.toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 font-bold text-red-700">
                        ৳{row.expense.toLocaleString()}
                      </td>
                      <td
                        className={`py-3 font-black ${
                          row.net >= 0 ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        ৳{row.net.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="rounded-2xl border-t-2 border-amber-400/50 bg-gradient-to-r from-emerald-950 via-emerald-950 to-slate-950 py-4 px-4 sm:px-6 text-[11px] text-emerald-200/80 shadow-md flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © {year} WafiRan Accounts. All rights reserved.{" "}
            <i>
              <b>Made By Alfa-Z</b>
            </i>
          </span>
          <Link
            href="/admin"
            className="text-amber-300 hover:underline font-bold"
          >
            ← ড্যাশবোর্ডে ফিরুন
          </Link>
        </footer>
      </div>
    </AdminShell>
  );
}