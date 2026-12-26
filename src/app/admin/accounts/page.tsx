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
  storeId?: string | null;
}

interface CollectedRecord {
  orderId: string;
  badge: string;
  customerName: string;
  phone: string;
  amount: number;
  collectedAt: string;
  dateKey: string;
  monthKey: string;
  yearKey: string;
}

interface PeriodRow {
  key: string;
  revenue: number;
  expense: number;
  net: number;
  orderCount: number;
  expenseCount: number;
}

interface AccountingCycleRecord {
  id: string;
  name: string;
  note?: string | null;
  startedAt: string;
  closedAt?: string | null;
  isActive: boolean;
  revenueTotal: number;
  expenseTotal: number;
  netTotal: number;
  createdAt: string;
  _count?: {
    orders: number;
    expenses: number;
  };
}

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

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

function toSafeDate(input: unknown): Date | null {
  if (!input) return null;
  const d = input instanceof Date ? input : new Date(String(input));
  return Number.isNaN(d.getTime()) ? null : d;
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

function buildPeriodBreakdown(
  collected: CollectedRecord[],
  expenseList: ExpenseRecord[],
  getKeyFromCollected: (c: CollectedRecord) => string,
  getKeyFromExpense: (e: ExpenseRecord) => string
): PeriodRow[] {
  const map = new Map<string, PeriodRow>();

  for (const c of collected) {
    const key = getKeyFromCollected(c);
    if (!key) continue;
    const cur = map.get(key) || {
      key,
      revenue: 0,
      expense: 0,
      net: 0,
      orderCount: 0,
      expenseCount: 0,
    };
    cur.revenue += c.amount;
    cur.orderCount += 1;
    map.set(key, cur);
  }

  for (const ex of expenseList) {
    const key = getKeyFromExpense(ex);
    if (!key) continue;
    const cur = map.get(key) || {
      key,
      revenue: 0,
      expense: 0,
      net: 0,
      orderCount: 0,
      expenseCount: 0,
    };
    cur.expense += ex.amount;
    cur.expenseCount += 1;
    map.set(key, cur);
  }

  return Array.from(map.values())
    .map((row) => ({
      ...row,
      net: row.revenue - row.expense,
    }))
    .sort((a, b) => b.key.localeCompare(a.key));
}

function LedgerSection({
  title,
  badge,
  formulaLabel,
  rows,
}: {
  title: string;
  badge: string;
  formulaLabel: string;
  rows: PeriodRow[];
}) {
  return (
    <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-emerald-950">
            {title}
          </h2>
          <p className="text-[11px] text-slate-500">
            সূত্র: {formulaLabel} আয় − খরচ = মোট নিট টাকা
          </p>
        </div>
        <span className="rounded-lg bg-emerald-950 px-2.5 py-1 text-[11px] font-extrabold text-amber-300">
          {badge}
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
          এখনো কোনো হিসাব নেই।
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {rows.map((row) => (
            <div
              key={row.key}
              className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="font-black text-emerald-950">{row.key}</div>
                <div className="text-[11px] text-slate-600 break-words">
                  আয়:{" "}
                  <span className="font-bold text-emerald-800">
                    ৳{row.revenue.toLocaleString()}
                  </span>{" "}
                  ({row.orderCount} অর্ডার) − খরচ:{" "}
                  <span className="font-bold text-red-700">
                    ৳{row.expense.toLocaleString()}
                  </span>{" "}
                  ({row.expenseCount} এন্ট্রি)
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <span className="block text-[10px] font-bold text-slate-500">
                  মোট নিট টাকা
                </span>
                <span
                  className={`text-sm sm:text-base font-black ${
                    row.net >= 0 ? "text-emerald-800" : "text-red-700"
                  }`}
                >
                  ৳{row.net.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminAccountsPage() {
  const apiAny = api as any;

  const [orders, setOrders] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [collectedOrdersFromApi, setCollectedOrdersFromApi] = useState<any[]>(
    []
  );
  const [cycles, setCycles] = useState<AccountingCycleRecord[]>([]);

  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingCycles, setLoadingCycles] = useState(true);
  const [submittingExpense, setSubmittingExpense] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingCycleId, setDeletingCycleId] = useState<string | null>(null);

  const [showCloseModal, setShowCloseModal] = useState(false);
  const [cycleName, setCycleName] = useState("");
  const [cycleNote, setCycleNote] = useState("");
  const [resetCollectedOnClose, setResetCollectedOnClose] = useState(true);
  const [closingCycle, setClosingCycle] = useState(false);
  const [deleteEntriesOnCycleDelete, setDeleteEntriesOnCycleDelete] =
    useState(false);

  const [fallbackMonth, setFallbackMonth] = useState("");
  const [todayKey, setTodayKey] = useState("");
  const [selectedYearFilter, setSelectedYearFilter] = useState<string>("ALL");
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>("ALL");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("কুরিয়ার");
  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const token = getToken();
      let res: any;
      if (typeof apiAny.getAdminOrders === "function") {
        res = await apiAny.getAdminOrders(token);
      } else if (typeof apiAny.getOrders === "function") {
        res = await apiAny.getOrders(token);
      } else {
        const response = await fetch(`${API_BASE}/orders/admin/all`, {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          cache: "no-store",
        });
        res = await response.json().catch(() => ({}));
      }

      const list =
        res?.data?.orders ||
        res?.data?.data ||
        res?.orders ||
        (Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : []);
      setOrders(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to fetch orders for accounts:", err);
    } finally {
      setLoadingOrders(false);
    }
  }, [apiAny]);

  const fetchAccountsFromDb = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/accounts/summary?month=ALL`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: "no-store",
      });

      const json = await response.json().catch(() => ({}));
      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || "হিসাব লোড করা যায়নি।");
      }

      const now = new Date();
      const defaultMonth = formatMonthKey(now);
      const defaultToday = formatDateKey(now);

      const rawExpenses = Array.isArray(json?.data?.expenses)
        ? json.data.expenses
        : [];
      const normalizedExpenses: ExpenseRecord[] = rawExpenses.map(
        (item: any, idx: number) => {
          const dt = toSafeDate(item?.date ?? item?.createdAt);
          const dKey = dt ? formatDateKey(dt) : defaultToday;
          const mKey = dKey.slice(0, 7) || defaultMonth;
          return {
            id: String(item?.id ?? `${now.getTime()}-${idx}`),
            title: String(item?.title ?? "খরচ"),
            category: String(item?.category || "অন্যান্য"),
            amount: Number(item?.amount ?? 0) || 0,
            month: mKey,
            date: dKey,
            storeId: item?.storeId ?? null,
          };
        }
      );

      const rawCollected = Array.isArray(json?.data?.collectedOrders)
        ? json.data.collectedOrders
        : [];

      setExpenses(normalizedExpenses);
      setCollectedOrdersFromApi(rawCollected);
    } catch (err: any) {
      console.error("Failed to fetch accounts summary:", err);
      setMsg({
        type: "err",
        text: err?.message || "ডাটাবেস থেকে হিসাব সিঙ্ক করা যায়নি।",
      });
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const fetchCyclesFromDb = useCallback(async () => {
    setLoadingCycles(true);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/accounts/cycles`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: "no-store",
      });

      const json = await response.json().catch(() => ({}));
      if (response.ok && json?.success !== false && Array.isArray(json?.data)) {
        setCycles(json.data);
      }
    } catch (err) {
      console.error("Failed to fetch accounting cycles:", err);
    } finally {
      setLoadingCycles(false);
    }
  }, []);

  const syncAllData = useCallback(async () => {
    await Promise.all([
      fetchAccountsFromDb(),
      fetchOrders(),
      fetchCyclesFromDb(),
    ]);
  }, [fetchAccountsFromDb, fetchOrders, fetchCyclesFromDb]);

  useEffect(() => {
    const clientNow = new Date();
    const currentMonth = formatMonthKey(clientNow);
    const currentToday = formatDateKey(clientNow);

    setFallbackMonth(currentMonth);
    setTodayKey(currentToday);
    setMonth((prev) => prev || currentMonth);
    setExpenseDate((prev) => prev || currentToday);

    syncAllData();
  }, [syncAllData]);

  async function handleAddExpense(e: React.FormEvent) {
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

    setSubmittingExpense(true);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/accounts/expenses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: title.trim(),
          category: category.trim() || "অন্যান্য",
          amount: numericAmount,
          date: activeDate,
        }),
      });

      const json = await response.json().catch(() => ({}));
      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || "খরচ সেভ করা যায়নি।");
      }

      setTitle("");
      setAmount("");
      setMsg({
        type: "ok",
        text: "নতুন খরচ ডাটাবেসে সেভ হয়েছে (সব ডিভাইসে সিঙ্ক হবে)।",
      });
      await fetchAccountsFromDb();
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "খরচ যোগ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setSubmittingExpense(false);
    }
  }

  async function handleDeleteExpense(id: string) {
    setMsg(null);
    setDeletingId(id);
    try {
      const token = getToken();
      const response = await fetch(
        `${API_BASE}/accounts/expenses/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      const json = await response.json().catch(() => ({}));
      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || "খরচ মুছে ফেলা যায়নি।");
      }

      setExpenses((prev) => prev.filter((item) => item.id !== id));
      setMsg({
        type: "ok",
        text: "খরচের এন্ট্রি ডাটাবেস থেকে মুছে ফেলা হয়েছে।",
      });
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "খরচ ডিলিট করতে সমস্যা হয়েছে।",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCloseCycle(e: React.FormEvent) {
    e.preventDefault();
    if (closingCycle) return;

    setMsg(null);
    setClosingCycle(true);
    try {
      const token = getToken();
      const defaultName = `Cycle ${todayKey || formatDateKey(new Date())}`;
      const response = await fetch(`${API_BASE}/accounts/cycles/close`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: cycleName.trim() || defaultName,
          note: cycleNote.trim() || undefined,
          resetCollected: resetCollectedOnClose,
        }),
      });

      const json = await response.json().catch(() => ({}));
      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || "হিসাব ক্লোজ করা যায়নি।");
      }

      setCycleName("");
      setCycleNote("");
      setShowCloseModal(false);
      setMsg({
        type: "ok",
        text: "পুরনো হিসাব আর্কাইভে সংরক্ষিত হয়েছে। এখন নতুন হিসাব শুরু হয়েছে।",
      });
      await syncAllData();
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "হিসাব ক্লোজ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setClosingCycle(false);
    }
  }

  async function handleDeleteCycle(cycle: AccountingCycleRecord) {
    if (deletingCycleId) return;

    const confirmText = deleteEntriesOnCycleDelete
      ? `"${cycle.name}" আর্কাইভ এবং এর খরচের এন্ট্রিগুলো চিরতরে মুছে ফেলবেন?`
      : `"${cycle.name}" আর্কাইভ রেকর্ডটি ডিলিট করবেন?`;

    if (!window.confirm(confirmText)) return;

    setMsg(null);
    setDeletingCycleId(cycle.id);
    try {
      const token = getToken();
      const query = deleteEntriesOnCycleDelete ? "?deleteEntries=true" : "";
      const response = await fetch(
        `${API_BASE}/accounts/cycles/${encodeURIComponent(cycle.id)}${query}`,
        {
          method: "DELETE",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      const json = await response.json().catch(() => ({}));
      if (!response.ok || json?.success === false) {
        throw new Error(json?.message || "আর্কাইভ ডিলিট করা যায়নি।");
      }

      setCycles((prev) => prev.filter((item) => item.id !== cycle.id));
      setMsg({
        type: "ok",
        text: `"${cycle.name}" আর্কাইভ মুছে ফেলা হয়েছে।`,
      });
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "আর্কাইভ ডিলিট করতে সমস্যা হয়েছে।",
      });
    } finally {
      setDeletingCycleId(null);
    }
  }

  const accountsSummary = useMemo(() => {
    const orderById = new Map<string, any>();
    for (const o of orders) {
      const oid = getOrderId(o);
      if (oid) orderById.set(oid, o);
    }

    const activeToday = todayKey;
    const activeCurrentMonth = fallbackMonth;
    const activeYear = activeCurrentMonth ? activeCurrentMonth.slice(0, 4) : "";

    const allCollectedEntries: CollectedRecord[] = collectedOrdersFromApi
      .map((order: any) => {
        const oid = getOrderId(order);
        const matchedOrder = orderById.get(oid) || order;
        const amt =
          Number(
            matchedOrder?.totalAmount ??
              matchedOrder?.total ??
              matchedOrder?.grandTotal ??
              0
          ) || 0;

        const collectedAtRaw =
          matchedOrder?.collectedAt ||
          matchedOrder?.updatedAt ||
          matchedOrder?.createdAt ||
          "";
        const dt = toSafeDate(collectedAtRaw);
        const dateKey = dt ? formatDateKey(dt) : activeToday;
        const monthKey = dateKey ? dateKey.slice(0, 7) : activeCurrentMonth;
        const yearKey = dateKey ? dateKey.slice(0, 4) : "";

        return {
          orderId: oid || String(Math.random()),
          badge: formatOrderBadge(matchedOrder),
          customerName:
            matchedOrder?.customerName ||
            matchedOrder?.user?.name ||
            "Customer",
          phone: matchedOrder?.phone || matchedOrder?.user?.phone || "-",
          amount: amt,
          collectedAt: collectedAtRaw ? String(collectedAtRaw) : "",
          dateKey,
          monthKey,
          yearKey,
        };
      })
      .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));

    const matchesFilter = (dateKey: string, monthKey: string) => {
      if (selectedMonthFilter !== "ALL") {
        return monthKey === selectedMonthFilter;
      }
      if (selectedYearFilter !== "ALL") {
        return dateKey.startsWith(`${selectedYearFilter}-`);
      }
      return true;
    };

    const filteredCollected = allCollectedEntries.filter((c) =>
      matchesFilter(c.dateKey, c.monthKey)
    );
    const filteredExpenses = expenses.filter((e) =>
      matchesFilter(e.date, e.month)
    );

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
      ? expenses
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
      ? expenses
          .filter((ex) => ex.month === activeCurrentMonth)
          .reduce((sum, ex) => sum + ex.amount, 0)
      : 0;
    const monthNet = monthRevenue - monthExpense;

    const yearRevenue = activeYear
      ? allCollectedEntries
          .filter((item) => item.yearKey === activeYear)
          .reduce((sum, item) => sum + item.amount, 0)
      : 0;
    const yearExpense = activeYear
      ? expenses
          .filter((ex) => ex.date.startsWith(`${activeYear}-`))
          .reduce((sum, ex) => sum + ex.amount, 0)
      : 0;
    const yearNet = yearRevenue - yearExpense;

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

    const dailyBreakdown = buildPeriodBreakdown(
      allCollectedEntries,
      expenses,
      (c) => c.dateKey,
      (e) => e.date
    );

    const monthlyBreakdown = buildPeriodBreakdown(
      allCollectedEntries,
      expenses,
      (c) => c.monthKey,
      (e) => e.month
    );

    const yearlyBreakdown = buildPeriodBreakdown(
      allCollectedEntries,
      expenses,
      (c) => c.yearKey,
      (e) => (e.date ? e.date.slice(0, 4) : "")
    );

    const monthSet = new Set<string>();
    const yearSet = new Set<string>();
    if (activeCurrentMonth) {
      monthSet.add(activeCurrentMonth);
      yearSet.add(activeCurrentMonth.slice(0, 4));
    }

    for (const c of allCollectedEntries) {
      if (c.monthKey) monthSet.add(c.monthKey);
      if (c.yearKey) yearSet.add(c.yearKey);
    }
    for (const ex of expenses) {
      if (ex.month) monthSet.add(ex.month);
      if (ex.date) yearSet.add(ex.date.slice(0, 4));
    }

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
      activeYear,
      yearRevenue,
      yearExpense,
      yearNet,
      categoryRows,
      dailyBreakdown,
      monthlyBreakdown,
      yearlyBreakdown,
      availableMonths: Array.from(monthSet).sort((a, b) => b.localeCompare(a)),
      availableYears: Array.from(yearSet).sort((a, b) => b.localeCompare(a)),
    };
  }, [
    orders,
    expenses,
    collectedOrdersFromApi,
    todayKey,
    fallbackMonth,
    selectedMonthFilter,
    selectedYearFilter,
  ]);

  return (
    <AdminShell
      title="অ্যাকাউন্ট ও হিসাব-নিকাশ"
      subtitle="প্রোডাক্ট বিক্রি (Collected Revenue), খরচ, দৈনিক, মাসিক ও বার্ষিক আয়"
    >
      <div className="space-y-5 sm:space-y-6 max-w-full overflow-x-hidden">
        {/* Banner & Filters */}
        <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-4 sm:p-6 text-white shadow-lg flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
              ✦ WafiRan Cloud Ledger · DB Synced
            </p>
            <h1 className="mt-1 text-lg sm:text-2xl font-black tracking-tight">
              হিসাব-নিকাশ, খরচ ও নিট আয়
            </h1>
            <p className="mt-1 text-xs text-emerald-100/85 leading-relaxed">
              সব হিসাব PostgreSQL-এ সংরক্ষিত—যেকোনো ডিভাইস থেকে লগইন করলেই একই তথ্য দেখা যাবে।
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedYearFilter}
              onChange={(e) => {
                setSelectedYearFilter(e.target.value);
                setSelectedMonthFilter("ALL");
              }}
              aria-label="বছর অনুযায়ী হিসাব ফিল্টার করুন"
              className="rounded-xl border border-amber-400/45 bg-emerald-950 px-3 py-2 text-xs font-extrabold text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
            >
              <option value="ALL">সব বছর</option>
              {accountsSummary.availableYears.map((yKey) => (
                <option key={yKey} value={yKey}>
                  সাল: {yKey}
                </option>
              ))}
            </select>

            <select
              value={selectedMonthFilter}
              onChange={(e) => setSelectedMonthFilter(e.target.value)}
              aria-label="মাস অনুযায়ী হিসাব ফিল্টার করুন"
              className="rounded-xl border border-amber-400/45 bg-emerald-950 px-3 py-2 text-xs font-extrabold text-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
            >
              <option value="ALL">সব মাস</option>
              {accountsSummary.availableMonths.map((mKey) => (
                <option key={mKey} value={mKey}>
                  মাস: {mKey}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={syncAllData}
              disabled={loadingSummary || loadingOrders || loadingCycles}
              className="rounded-xl border border-amber-400/50 bg-emerald-950/80 px-3.5 py-2 text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer disabled:opacity-60"
            >
              {loadingSummary || loadingOrders || loadingCycles
                ? "সিঙ্ক হচ্ছে..."
                : "↻ সিঙ্ক"}
            </button>

            <button
              type="button"
              onClick={() => setShowCloseModal((prev) => !prev)}
              className="rounded-xl border border-amber-300/70 bg-red-600 px-3.5 py-2 text-xs font-black text-white hover:bg-red-500 transition cursor-pointer"
            >
              {showCloseModal ? "বন্ধ করুন" : "হিসাব ক্লোজ ও নতুন শুরু"}
            </button>

            <Link
              href="/admin/orders"
              className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition text-center"
            >
              অর্ডার পেজ →
            </Link>
          </div>
        </div>

        {/* Close & Start New Cycle Panel */}
        {showCloseModal && (
          <form
            onSubmit={handleCloseCycle}
            className="rounded-2xl border border-amber-400/60 bg-white p-4 sm:p-5 shadow-md space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-black text-emerald-950">
                  পুরনো হিসাব ক্লোজ করে নতুন সাইকেল শুরু করুন
                </h2>
                <p className="text-[11px] text-slate-500">
                  বর্তমান হিসাবের সামারি আর্কাইভে জমা হবে; না চাইলে সারা বছর/সারাজীবন ক্লোজ না করেই রাখতে পারেন।
                </p>
              </div>
              <span className="rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-1 text-[11px] font-extrabold text-emerald-950">
                Archive & Reset
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={cycleName}
                onChange={(e) => setCycleName(e.target.value)}
                placeholder={`সাইকেলের নাম (যেমন: Testing ${todayKey || "2026"})`}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-emerald-700 focus:outline-none"
              />
              <input
                type="text"
                value={cycleNote}
                onChange={(e) => setCycleNote(e.target.value)}
                placeholder="নোট (ঐচ্ছিক)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={resetCollectedOnClose}
                onChange={(e) => setResetCollectedOnClose(e.target.checked)}
                className="rounded border-slate-300"
              />
              ক্লোজ করার পর বর্তমান Collected Revenue রিসেট করে নতুন হিসাব শুরু করুন
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={closingCycle}
                className="rounded-xl bg-emerald-950 px-4 py-2 text-xs font-black text-amber-300 hover:bg-emerald-900 transition cursor-pointer disabled:opacity-60"
              >
                {closingCycle ? "ক্লোজ হচ্ছে..." : "নিশ্চিত করে ক্লোজ করুন"}
              </button>
              <button
                type="button"
                onClick={() => setShowCloseModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                বাতিল
              </button>
            </div>
          </form>
        )}

        {/* Status Message */}
        {msg && (
          <div
            className={`rounded-xl border p-3 text-xs font-bold flex items-center justify-between gap-2 ${
              msg.type === "ok"
                ? "border-emerald-400/60 bg-emerald-50 text-emerald-950"
                : "border-red-300 bg-red-50 text-red-700"
            }`}
          >
            <span className="break-words">{msg.text}</span>
            <button
              type="button"
              onClick={() => setMsg(null)}
              className="font-black cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        {/* 1. Overall Totals */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:gap-4">
          <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-br from-emerald-950 to-emerald-900 p-4 sm:p-5 text-white shadow-md">
            <p className="text-xs font-bold text-amber-300">
              ১. Collected Revenue
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-black text-white">
              ৳{accountsSummary.totalCollectedRevenue.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-emerald-100/80">
              {accountsSummary.collectedEntries.length} টি সফল কালেকশন অর্ডার
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md">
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

          <div className="rounded-2xl border border-amber-400/40 bg-white p-4 sm:p-5 shadow-md">
            <p className="text-xs font-bold text-emerald-950">
              ৩. নিট আয় (Net Income)
            </p>
            <p
              className={`mt-1.5 text-2xl sm:text-3xl font-black ${
                accountsSummary.netIncome >= 0
                  ? "text-emerald-800"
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

        {/* 2. Daily, Monthly, Yearly Summary Cards */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-emerald-950">
                দিনের হিসাব ({todayKey || "আজ"})
              </h2>
              <span className="rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-950">
                Daily
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-emerald-50/90 p-3 border border-emerald-200/70">
                <span className="block text-slate-600">আয়</span>
                <span className="mt-0.5 block text-sm font-black text-emerald-950">
                  ৳{accountsSummary.todayRevenue.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-red-50/80 p-3 border border-red-200/70">
                <span className="block text-slate-600">খরচ</span>
                <span className="mt-0.5 block text-sm font-black text-red-700">
                  ৳{accountsSummary.todayExpense.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-amber-50/60 p-3 border border-amber-300/60">
                <span className="block text-slate-600">নিট আয়</span>
                <span
                  className={`mt-0.5 block text-sm font-black ${
                    accountsSummary.todayNet >= 0
                      ? "text-emerald-800"
                      : "text-red-700"
                  }`}
                >
                  ৳{accountsSummary.todayNet.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-emerald-950">
                মাসের হিসাব ({fallbackMonth || "এই মাস"})
              </h2>
              <span className="rounded-lg bg-emerald-950 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-300">
                Monthly
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-emerald-50/90 p-3 border border-emerald-200/70">
                <span className="block text-slate-600">আয়</span>
                <span className="mt-0.5 block text-sm font-black text-emerald-950">
                  ৳{accountsSummary.monthRevenue.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-red-50/80 p-3 border border-red-200/70">
                <span className="block text-slate-600">খরচ</span>
                <span className="mt-0.5 block text-sm font-black text-red-700">
                  ৳{accountsSummary.monthExpense.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-amber-50/60 p-3 border border-amber-300/60">
                <span className="block text-slate-600">নিট আয়</span>
                <span
                  className={`mt-0.5 block text-sm font-black ${
                    accountsSummary.monthNet >= 0
                      ? "text-emerald-800"
                      : "text-red-700"
                  }`}
                >
                  ৳{accountsSummary.monthNet.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-emerald-950">
                বছরের হিসাব ({accountsSummary.activeYear || "এই বছর"})
              </h2>
              <span className="rounded-lg bg-emerald-900 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-300">
                Yearly
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-emerald-50/90 p-3 border border-emerald-200/70">
                <span className="block text-slate-600">আয়</span>
                <span className="mt-0.5 block text-sm font-black text-emerald-950">
                  ৳{accountsSummary.yearRevenue.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-red-50/80 p-3 border border-red-200/70">
                <span className="block text-slate-600">খরচ</span>
                <span className="mt-0.5 block text-sm font-black text-red-700">
                  ৳{accountsSummary.yearExpense.toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-amber-50/60 p-3 border border-amber-300/60">
                <span className="block text-slate-600">নিট আয়</span>
                <span
                  className={`mt-0.5 block text-sm font-black ${
                    accountsSummary.yearNet >= 0
                      ? "text-emerald-800"
                      : "text-red-700"
                  }`}
                >
                  ৳{accountsSummary.yearNet.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Step-by-Step Breakdown: Daily -> Monthly -> Yearly */}
        <div className="space-y-5">
          <LedgerSection
            title="১. দিনের হিসাব (প্রতিদিন)"
            badge="Daily"
            formulaLabel="দিনের"
            rows={accountsSummary.dailyBreakdown}
          />
          <LedgerSection
            title="২. মাসের হিসাব (প্রতি মাস)"
            badge="Monthly"
            formulaLabel="মাসের"
            rows={accountsSummary.monthlyBreakdown}
          />
          <LedgerSection
            title="৩. সারাবছরের হিসাব (বছরভিত্তিক)"
            badge="Yearly"
            formulaLabel="বছরের"
            rows={accountsSummary.yearlyBreakdown}
          />
        </div>

        {/* 4. Add Expense & Expenses List */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={handleAddExpense}
            className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3"
          >
            <h2 className="text-sm sm:text-base font-extrabold text-emerald-950">
              নতুন খরচ যোগ করুন
            </h2>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="খরচের বিবরণ (যেমন: প্যাকেজিং)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-emerald-700 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="ক্যাটাগরি"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-emerald-700 focus:outline-none"
              />
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="টাকার পরিমাণ"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:border-emerald-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submittingExpense}
              className="w-full rounded-xl bg-emerald-950 py-2.5 text-xs font-black text-amber-300 hover:bg-emerald-900 transition cursor-pointer disabled:opacity-60"
            >
              {submittingExpense ? "সেভ হচ্ছে..." : "+ খরচ সেভ করুন"}
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-emerald-950">
                খরচের তালিকা
              </h2>
              <span className="rounded-xl bg-red-50 border border-red-200 px-3 py-1 text-xs font-black text-red-700">
                মোট: ৳{accountsSummary.totalExpense.toLocaleString()}
              </span>
            </div>

            {accountsSummary.filteredExpenses.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                কোনো খরচের এন্ট্রি নেই।
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {accountsSummary.filteredExpenses.map((ex) => (
                  <div
                    key={ex.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-emerald-950 truncate">
                        {ex.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {ex.category} · {ex.date}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-black text-red-700">
                        ৳{ex.amount.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(ex.id)}
                        disabled={deletingId === ex.id}
                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-600 hover:text-white transition cursor-pointer disabled:opacity-50"
                      >
                        {deletingId === ex.id ? "..." : "ডিলিট"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 5. Collected Revenue Orders List */}
        <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-emerald-950">
              Collected Revenue তালিকা
            </h2>
            <span className="rounded-xl bg-emerald-950 px-3 py-1 text-xs font-black text-amber-300">
              মোট: ৳{accountsSummary.totalCollectedRevenue.toLocaleString()}
            </span>
          </div>

          {accountsSummary.collectedEntries.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              বর্তমান সাইকেলে কোনো Collected Revenue নেই।
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {accountsSummary.collectedEntries.map((item) => (
                <div
                  key={item.orderId}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-black text-emerald-950">
                      {item.badge}
                    </span>{" "}
                    <span className="text-slate-700">· {item.customerName}</span>
                    <div className="text-[11px] text-slate-500">
                      {item.phone} · {formatDateTimeBn(item.collectedAt)}
                    </div>
                  </div>
                  <span className="font-black text-emerald-800 shrink-0">
                    ৳{item.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 6. Archived Cycles History */}
        <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-emerald-950">
                আর্কাইভ করা হিসাব (Closed Cycles)
              </h2>
              <p className="text-[11px] text-slate-500">
                পুরনো ক্লোজড হিসাবগুলো এখানে জমা থাকে—প্রয়োজনে ডিলিট করতে পারবেন।
              </p>
            </div>
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-red-700 cursor-pointer">
              <input
                type="checkbox"
                checked={deleteEntriesOnCycleDelete}
                onChange={(e) =>
                  setDeleteEntriesOnCycleDelete(e.target.checked)
                }
                className="rounded border-slate-300"
              />
              ডিলিটে খরচের এন্ট্রিও মুছুন
            </label>
          </div>

          {cycles.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              এখনো কোনো ক্লোজড হিসাব নেই।
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {cycles.map((cycle) => (
                <div
                  key={cycle.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-black text-emerald-950">
                      {cycle.name}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      আয়: ৳{Number(cycle.revenueTotal || 0).toLocaleString()} −
                      খরচ: ৳{Number(cycle.expenseTotal || 0).toLocaleString()} =
                      নিট: ৳{Number(cycle.netTotal || 0).toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      ক্লোজড: {formatDateTimeBn(cycle.closedAt || cycle.createdAt)}
                      {cycle.note ? ` · ${cycle.note}` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCycle(cycle)}
                    disabled={deletingCycleId === cycle.id}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-600 hover:text-white transition cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {deletingCycleId === cycle.id ? "মুছছে..." : "ডিলিট"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}