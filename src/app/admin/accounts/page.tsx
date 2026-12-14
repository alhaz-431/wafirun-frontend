"use client";

import React, { useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

interface ExpenseRecord {
  id: string;
  title: string;
  amount: number;
  month: string; // YYYY-MM
  date: string; // YYYY-MM-DD
}

const EXPENSE_STORAGE_KEY = "wafiran_admin_expenses_v1";

function getCurrentMonthKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}`;
}

function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function AdminAccountsPage() {
  const apiAny = api as any;

  const [orders, setOrders] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [fallbackMonth, setFallbackMonth] = useState("");

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    const currentMonth = getCurrentMonthKey();
    setFallbackMonth(currentMonth);
    setMonth((prev) => prev || currentMonth);

    try {
      const saved = localStorage.getItem(EXPENSE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setExpenses(parsed);
        }
      }
    } catch {
      // ignore storage error
    }

    async function fetchOrders() {
      setLoadingOrders(true);
      try {
        const token = getToken();
        const baseUrl =
          process.env.NEXT_PUBLIC_API_URL ||
          "https://wafiranbackend-1.onrender.com/api/v1";

        const res =
          typeof apiAny.getOrders === "function"
            ? await apiAny.getOrders(token)
            : await fetch(`${baseUrl}/orders`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
              }).then((r) => r.json());

        const list =
          res?.data?.orders ||
          res?.data?.data ||
          (Array.isArray(res?.data) ? res.data : []);
        setOrders(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error("Failed to fetch orders for accounts:", err);
      } finally {
        setLoadingOrders(false);
      }
    }

    fetchOrders();
  }, [apiAny]);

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

    const activeMonth = month || fallbackMonth || getCurrentMonthKey();

    const record: ExpenseRecord = {
      id: String(Date.now()),
      title: title.trim(),
      amount: numericAmount,
      month: activeMonth,
      date: getTodayDateKey(),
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

    const totalIncome = totalSales - totalExpense;

    const monthMap = new Map<
      string,
      { month: string; sales: number; expense: number; income: number }
    >();

    for (const order of activeOrders) {
      const rawDate = order?.createdAt || order?.date;
      const monthKey =
        (rawDate ? String(rawDate).slice(0, 7) : "") ||
        fallbackMonth ||
        "Unknown";
      const row = monthMap.get(monthKey) || {
        month: monthKey,
        sales: 0,
        expense: 0,
        income: 0,
      };
      row.sales += Number(order?.totalAmount ?? order?.total ?? 0);
      monthMap.set(monthKey, row);
    }

    for (const exp of expenses) {
      const monthKey =
        exp.month ||
        (exp.date ? exp.date.slice(0, 7) : "") ||
        fallbackMonth ||
        "Unknown";
      const row = monthMap.get(monthKey) || {
        month: monthKey,
        sales: 0,
        expense: 0,
        income: 0,
      };
      row.expense += Number(exp.amount || 0);
      monthMap.set(monthKey, row);
    }

    const monthlyRows = Array.from(monthMap.values())
      .map((entry) => ({
        ...entry,
        income: entry.sales - entry.expense,
      }))
      .sort((a, b) => b.month.localeCompare(a.month));

    return {
      totalSales,
      totalExpense,
      totalIncome,
      monthlyRows,
    };
  }, [orders, expenses, fallbackMonth]);

  return (
    <AdminShell
      title="হিসাব-নিকাশ ও খরচ"
      subtitle="খরচ যোগ, খরচের লিস্ট, মাসিক খরচ, মাসিক বিক্রি, মাসিক আয় ও মোট আয়"
    >
      {msg && (
        <div
          className={`mb-4 rounded-xl border p-3 text-xs font-bold ${
            msg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Totals Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-6">
        <div className="rounded-2xl border bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">মোট বিক্রি</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-950">
            {loadingOrders ? "..." : `৳${accountsSummary.totalSales}`}
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">মোট খরচ</p>
          <p className="mt-1 text-2xl font-extrabold text-red-700">
            ৳{accountsSummary.totalExpense}
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">মোট আয় (Net)</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            ৳{accountsSummary.totalIncome}
          </p>
        </div>
      </div>

      {/* Add Expense & Expense List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 mb-6">
        <form
          onSubmit={handleAddExpense}
          className="lg:col-span-5 rounded-2xl border bg-white p-5 shadow-2xs space-y-3.5"
        >
          <h2 className="text-base font-extrabold text-emerald-950">
            নতুন খরচ যুক্ত করুন
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              কোথায় খরচ হয়েছে? *
            </label>
            <input
              type="text"
              required
              placeholder="যেমন: কুরিয়ার, প্যাকেজিং, অ্যাড"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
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
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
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
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 transition"
          >
            খরচ যুক্ত করুন
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border bg-white p-5 shadow-2xs space-y-3">
          <h2 className="text-base font-extrabold text-emerald-950">
            কোথায় কত টাকা খরচ হয়েছে ({expenses.length})
          </h2>

          {expenses.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              এখনো কোনো খরচ যুক্ত করা হয়নি।
            </p>
          ) : (
            <div className="divide-y">
              {expenses.map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-800">{ex.title}</p>
                    <p className="text-xs text-slate-500">
                      মাস: {ex.month} • তারিখ: {ex.date}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-red-700">
                      ৳{ex.amount}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(ex.id)}
                      className="rounded-lg border px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100"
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

      {/* Monthly Performance Table */}
      <div className="rounded-2xl border bg-white p-5 shadow-2xs space-y-3">
        <h2 className="text-base font-extrabold text-emerald-950">
          মাসিক পারফরম্যান্স (মাসিক বিক্রি, মাসিক খরচ ও মাসিক আয়)
        </h2>

        {accountsSummary.monthlyRows.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
            এখনো কোনো মাসিক হিসাব তৈরি হয়নি।
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-slate-500">
                  <th className="py-2.5 pr-4">মাস</th>
                  <th className="py-2.5 pr-4">মাসিক বিক্রি</th>
                  <th className="py-2.5 pr-4">মাসিক খরচ</th>
                  <th className="py-2.5">মাসিক আয়</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {accountsSummary.monthlyRows.map((row) => (
                  <tr key={row.month}>
                    <td className="py-3 pr-4 font-bold text-slate-800">
                      {row.month}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-emerald-900">
                      ৳{row.sales}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-red-700">
                      ৳{row.expense}
                    </td>
                    <td className="py-3 font-extrabold text-emerald-700">
                      ৳{row.income}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}