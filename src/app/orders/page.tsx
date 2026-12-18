"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

const TRACKER_STEPS = [
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

const LAST_CODE_KEY = "wafiran_last_order_code_v1";
const LAST_PHONE_KEY = "wafiran_last_order_phone_v1";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

function getOrderId(order: any): string {
  return String(order?.id ?? order?._id ?? "");
}

function formatOrderBadge(order: any): string {
  const raw = order?.orderNo ?? order?.orderNumber;
  if (raw !== undefined && raw !== null && String(raw).trim() !== "") {
    const num = Number(raw);
    if (!Number.isNaN(num) && num > 0) {
      return `WR-${String(num).padStart(4, "0")}`;
    }
    return String(raw).trim();
  }
  const id = getOrderId(order);
  return id ? id.slice(-6).toUpperCase() : "ORDER";
}

function getStepIndex(status: string): number {
  const normalized = String(status || "PENDING").toUpperCase();
  const idx = TRACKER_STEPS.findIndex((s) => s.key === normalized);
  return idx === -1 ? 0 : idx;
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "CONFIRMED":
      return "bg-emerald-100 text-emerald-950 border-emerald-300";
    case "SHIPPED":
      return "bg-teal-100 text-teal-950 border-teal-300";
    case "DELIVERED":
      return "bg-emerald-950 text-amber-300 border-amber-400/60";
    case "CANCELLED":
      return "bg-red-100 text-red-700 border-red-200";
    default:
      return "bg-amber-100 text-amber-950 border-amber-300";
  }
}

function extractOrders(res: any): any[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data?.orders)) return res.data.orders;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.items)) return res.data.items;
  if (Array.isArray(res?.orders)) return res.orders;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

function isAuthOrTokenError(err: any): boolean {
  const status = Number(err?.status ?? err?.statusCode ?? 0);
  const msg = String(err?.message || "").toLowerCase();
  return (
    status === 401 ||
    status === 403 ||
    msg.includes("token") ||
    msg.includes("unauthorized") ||
    msg.includes("লগইন")
  );
}

function formatOrderDate(order: any): string {
  const raw =
    order?.createdAt ||
    order?.created_at ||
    order?.orderDate ||
    order?.updatedAt ||
    null;
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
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

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [trackingBlocked, setTrackingBlocked] = useState(false);
  const [error, setError] = useState("");
  const [copiedCode, setCopiedCode] = useState("");
  const [logoError, setLogoError] = useState(false);

  const fetchOrders = useCallback(async (rawQuery = "") => {
    setLoading(true);
    setError("");
    setTrackingBlocked(false);

    const cleaned = rawQuery.trim();
    const isPhone = /^01\d{9}$/.test(cleaned);
    const queryStr = cleaned
      ? isPhone
        ? `phone=${encodeURIComponent(cleaned)}`
        : `code=${encodeURIComponent(cleaned)}`
      : "";

    try {
      const res: any = await api.getMyOrders(queryStr);
      setOrders(extractOrders(res));
      return;
    } catch (primaryErr: any) {
      try {
        const trackUrl = queryStr
          ? `${API_BASE}/orders/track?${queryStr}`
          : `${API_BASE}/orders/track`;
        const response = await fetch(trackUrl, { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          setOrders(extractOrders(data));
          return;
        }
        if (response.status === 401 || response.status === 403) {
          setTrackingBlocked(true);
          setOrders([]);
          return;
        }
      } catch {
        // ignore secondary error
      }

      if (isAuthOrTokenError(primaryErr)) {
        setTrackingBlocked(true);
        setOrders([]);
      } else {
        setError("এই মুহূর্তে অর্ডার স্ট্যাটাস আনা যাচ্ছে না। একটু পর আবার চেষ্টা করুন।");
        setOrders([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let initialQuery = "";
    try {
      const savedCode = (localStorage.getItem(LAST_CODE_KEY) || "").trim();
      const savedPhone = (localStorage.getItem(LAST_PHONE_KEY) || "").trim();
      initialQuery = savedCode || savedPhone;
    } catch {
      // ignore storage errors
    }

    setSearchInput(initialQuery);
    setActiveQuery(initialQuery);
    fetchOrders(initialQuery);
  }, [fetchOrders]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = searchInput.trim();
    setActiveQuery(cleaned);

    try {
      if (cleaned) {
        if (/^01\d{9}$/.test(cleaned)) {
          localStorage.setItem(LAST_PHONE_KEY, cleaned);
        } else {
          localStorage.setItem(LAST_CODE_KEY, cleaned);
        }
      }
    } catch {
      // ignore storage errors
    }

    fetchOrders(cleaned);
  }

  function handleClear() {
    setSearchInput("");
    setActiveQuery("");
    try {
      localStorage.removeItem(LAST_CODE_KEY);
      localStorage.removeItem(LAST_PHONE_KEY);
    } catch {
      // ignore storage errors
    }
    fetchOrders("");
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(""), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  const displayedOrders = useMemo(() => {
    const q = activeQuery.trim().toLowerCase();
    if (!q) return orders;

    const matched = orders.filter((order) => {
      const badge = formatOrderBadge(order).toLowerCase();
      const id = getOrderId(order).toLowerCase();
      const orderNum = String(order?.orderNo ?? order?.orderNumber ?? "").toLowerCase();
      const phone = String(order?.phone ?? order?.user?.phone ?? "").toLowerCase();
      return (
        badge.includes(q) ||
        orderNum.includes(q) ||
        id.includes(q) ||
        phone.includes(q)
      );
    });

    return matched.length > 0 ? matched : orders;
  }, [orders, activeQuery]);

  return (
    <div className="bg-gradient-to-b from-emerald-950/[0.04] via-slate-50 to-amber-50/30 pb-12">
      <div className="mx-auto max-w-3xl px-3 sm:px-4 py-3 space-y-3">
        {/* Colored Logo + Brand Banner */}
        <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 p-3.5 sm:p-4 text-white shadow-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/60 bg-gradient-to-br from-amber-400/25 to-emerald-800/70 p-1 shadow-inner">
              {logoError ? (
                <span className="text-sm font-black text-amber-300">WR</span>
              ) : (
                <img
                  src="/logo.png"
                  alt="WafiRan"
                  className="h-full w-full object-contain"
                  onError={() => setLogoError(true)}
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-300">
                  WafiRan Live
                </span>
                <span className="text-[10px] font-bold text-emerald-200/85">
                  Mymensingh Store
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                Order Tracker
              </h1>
              <p className="text-[11px] text-emerald-100/85 truncate">
                Order Code (WR-0001) বা ফোন নম্বর দিয়ে বর্তমান অবস্থা দেখুন।
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => fetchOrders(activeQuery)}
              className="rounded-xl border border-amber-400/45 bg-emerald-950/75 px-2.5 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer"
            >
              ↻ রিফ্রেশ
            </button>
            <Link
              href="/"
              className="rounded-xl bg-amber-400 px-2.5 py-1.5 text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
            >
              হোম
            </Link>
          </div>
        </div>

        {/* Search Box */}
        <form
          onSubmit={handleSearch}
          className="rounded-2xl border border-emerald-950/15 bg-white p-2.5 shadow-sm flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Order Code (WR-0001) বা ফোন নম্বর (01XXXXXXXXX) লিখুন"
            className="flex-1 rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-emerald-700"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 sm:flex-initial rounded-xl bg-gradient-to-r from-emerald-950 to-emerald-900 px-4 py-2 text-xs font-extrabold text-amber-300 hover:from-emerald-900 hover:to-emerald-800 transition cursor-pointer"
            >
              ট্র্যাক করুন
            </button>
            {activeQuery && (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-xl border border-emerald-950/20 px-3 py-2 text-xs font-bold text-emerald-950 hover:bg-slate-50 transition cursor-pointer"
              >
                রিসেট
              </button>
            )}
          </div>
        </form>

        {loading ? (
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-6 text-center text-sm font-bold text-emerald-900/75 shadow-sm">
            অর্ডার স্ট্যাটাস লোড হচ্ছে...
          </div>
        ) : trackingBlocked ? (
          <div className="rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-50 to-emerald-50/60 p-4 text-center space-y-1.5 shadow-sm">
            <p className="text-sm font-black text-emerald-950">
              এই Order Code বা ফোন নম্বরের লাইভ ট্র্যাকিং সার্ভার আপাতত লগইন ছাড়া ব্লকড আছে।
            </p>
            <p className="text-xs text-emerald-900/80">
              কাস্টমারের লগইন লাগবে না—ব্যাকএন্ডে পাবলিক ট্র্যাকিং চালু করলেই Pending / Confirmed / Shipped / Delivered দেখাবে।
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-bold text-red-700">
            {error}
          </div>
        ) : displayedOrders.length === 0 ? (
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-6 text-center space-y-1.5 shadow-sm">
            <p className="text-sm font-extrabold text-emerald-950">
              কোনো অর্ডার পাওয়া যায়নি।
            </p>
            <p className="text-xs text-emerald-900/70">
              অর্ডার করার পর প্রাপ্ত Order Code অথবা ফোন নম্বর লিখে আবার চেষ্টা করুন।
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedOrders.map((order: any, idx: number) => {
              const id = getOrderId(order) || String(idx + 1);
              const badge = formatOrderBadge(order);
              const status = String(order?.status || "PENDING").toUpperCase();
              const isCancelled = status === "CANCELLED";
              const currentIdx = getStepIndex(status);
              const total = Number(
                order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0
              );
              const dateLabel = formatOrderDate(order);

              return (
                <div
                  key={id}
                  className="rounded-2xl border border-emerald-950/15 bg-white p-3.5 sm:p-4 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg border border-amber-400/40 bg-emerald-950 px-2.5 py-1 text-xs font-black text-amber-300">
                          #{badge}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(badge)}
                          className="rounded-lg border border-emerald-950/15 bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-emerald-950 hover:bg-amber-100 transition cursor-pointer"
                        >
                          {copiedCode === badge ? "কপি হয়েছে ✓" : "কোড কপি"}
                        </button>
                        <span className="text-sm font-black text-emerald-950">
                          ৳{total.toLocaleString()}
                        </span>
                      </div>
                      {dateLabel && (
                        <p className="text-[11px] font-semibold text-emerald-900/75">
                          🕒 {dateLabel}
                        </p>
                      )}
                    </div>

                    <span
                      className={`rounded-xl border px-3 py-1 text-[11px] font-extrabold ${getStatusBadgeClass(
                        status
                      )}`}
                    >
                      {status}
                    </span>
                  </div>

                  {isCancelled ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                      এই অর্ডারটি বাতিল (CANCELLED) করা হয়েছে।
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {TRACKER_STEPS.map((step, stepIdx) => {
                        const done = stepIdx <= currentIdx;
                        return (
                          <div key={step.key} className="space-y-1">
                            <div
                              className={`h-2 rounded-full transition-all ${
                                done
                                  ? "bg-gradient-to-r from-emerald-700 to-amber-500"
                                  : "bg-emerald-950/10"
                              }`}
                            />
                            <div
                              className={`text-center text-[10px] sm:text-[11px] font-extrabold ${
                                done ? "text-emerald-950" : "text-emerald-900/40"
                              }`}
                            >
                              {step.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}