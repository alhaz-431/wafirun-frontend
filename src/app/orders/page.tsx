"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

const TRACKER_STEPS = [
  { key: "PENDING", label: "Pending", desc: "অর্ডার রিসিভড" },
  { key: "CONFIRMED", label: "Confirmed", desc: "কনফার্মড" },
  { key: "SHIPPED", label: "Shipped", desc: "কুরিয়ারে পাঠানো হয়েছে" },
  { key: "DELIVERED", label: "Delivered", desc: "ডেলিভারি সম্পন্ন" },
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
      return "bg-emerald-950 text-amber-300 border-amber-400/70";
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

function normalizeSearchInput(raw: string): {
  cleaned: string;
  isPhone: boolean;
  queryStr: string;
} {
  const cleaned = raw.trim().replace(/^#+/, "").trim();
  if (!cleaned) {
    return { cleaned: "", isPhone: false, queryStr: "" };
  }

  const digits = cleaned.replace(/\D/g, "");
  const normalizedPhone =
    digits.startsWith("880") && digits.length === 13
      ? digits.slice(2)
      : digits;
  const isPhone = /^01[3-9]\d{8}$/.test(normalizedPhone);

  return {
    cleaned: isPhone ? normalizedPhone : cleaned,
    isPhone,
    queryStr: isPhone
      ? `phone=${encodeURIComponent(normalizedPhone)}`
      : `code=${encodeURIComponent(cleaned)}`,
  };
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
  const [loading, setLoading] = useState(false);
  const [trackingBlocked, setTrackingBlocked] = useState(false);
  const [error, setError] = useState("");
  const [copiedCode, setCopiedCode] = useState("");
  const [logoError, setLogoError] = useState(false);

  const fetchOrders = useCallback(async (rawQuery = "") => {
    const { queryStr } = normalizeSearchInput(rawQuery);
    if (!queryStr) {
      setOrders([]);
      setError("");
      setTrackingBlocked(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setTrackingBlocked(false);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

    try {
      const trackUrl = `${API_BASE}/orders/track?${queryStr}`;
      const response = await fetch(trackUrl, {
        cache: "no-store",
        signal: controller.signal,
      });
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

      setError(data?.message || "সার্ভার থেকে অর্ডার তথ্য আনা যায়নি।");
      setOrders([]);
    } catch (err: any) {
      if (err?.name === "AbortError") {
        setError("সার্ভার রেসপন্স করতে দেরি করছে। একটু পর আবার রিফ্রেশ দিন।");
        setOrders([]);
        return;
      }

      try {
        const res: any = await api.getMyOrders(queryStr);
        setOrders(extractOrders(res));
      } catch (fallbackErr: any) {
        if (isAuthOrTokenError(fallbackErr)) {
          setTrackingBlocked(true);
          setOrders([]);
        } else {
          setError(
            "এই মুহূর্তে অর্ডার স্ট্যাটাস আনা যাচ্ছে না। একটু পর আবার চেষ্টা করুন।"
          );
          setOrders([]);
        }
      }
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem(LAST_CODE_KEY);
      localStorage.removeItem(LAST_PHONE_KEY);
    } catch {
      // ignore storage errors
    }

    setSearchInput("");
    setActiveQuery("");
    setOrders([]);
    setLoading(false);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const { cleaned } = normalizeSearchInput(searchInput);
    setSearchInput(cleaned);
    setActiveQuery(cleaned);

    if (!cleaned) {
      setOrders([]);
      setError("");
      setTrackingBlocked(false);
      return;
    }

    fetchOrders(cleaned);
  }

  function handleClear() {
    setSearchInput("");
    setActiveQuery("");
    setOrders([]);
    setError("");
    setTrackingBlocked(false);
    try {
      localStorage.removeItem(LAST_CODE_KEY);
      localStorage.removeItem(LAST_PHONE_KEY);
    } catch {
      // ignore storage errors
    }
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
    const q = activeQuery.trim().replace(/^#+/, "").toLowerCase();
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
    <div className="bg-gradient-to-b from-emerald-950/[0.05] via-slate-50 to-amber-50/30 pb-4 md:pb-8">
      <div className="mx-auto max-w-6xl px-3 sm:px-5 lg:px-6 py-3 sm:py-4 space-y-3 sm:space-y-4">
        {/* Brand Logo + Gradient Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-amber-400/50 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 p-4 sm:p-5 text-white shadow-lg">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-amber-400/15 blur-2xl" />
          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-400/70 bg-gradient-to-br from-amber-400/30 via-emerald-900 to-emerald-950 p-1.5 shadow-md">
                {logoError ? (
                  <span className="text-base font-black text-amber-300">WR</span>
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
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-amber-400/50 bg-amber-400/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    ✦ WafiRan Live Tracker
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-100/90">
                    ময়মনসিংহ ৳৬০ • বাইরে ৳১২০
                  </span>
                </div>
                <h1 className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-white">
                  অর্ডার ট্র্যাকিং
                </h1>
                <p className="text-xs sm:text-sm text-emerald-100/85">
                  লগইন ছাড়াই Order Code (WR-0001) অথবা ফোন নম্বর দিয়ে লাইভ স্ট্যাটাস দেখুন।
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start md:self-center shrink-0">
              <button
                type="button"
                onClick={() => fetchOrders(activeQuery || searchInput)}
                className="rounded-xl border border-amber-400/50 bg-emerald-950/75 px-3.5 py-2 text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer"
              >
                ↻ রিফ্রেশ
              </button>
              <Link
                href="/"
                className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition shadow-sm"
              >
                হোম
              </Link>
            </div>
          </div>
        </div>

        {/* Search Bar + Quick Hints */}
        <div className="rounded-2xl border border-emerald-950/15 bg-white p-3 sm:p-4 shadow-sm space-y-2.5">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Order Code (যেমন WR-0013) বা ফোন নম্বর (01XXXXXXXXX) লিখুন"
              autoComplete="off"
              className="flex-1 rounded-xl border border-emerald-950/20 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-700 focus:bg-white transition"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 sm:flex-initial rounded-xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-amber-300 hover:opacity-95 transition cursor-pointer shadow-sm"
              >
                ট্র্যাক করুন
              </button>
              {(activeQuery || searchInput) && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-xl border border-emerald-950/20 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-emerald-950 hover:bg-slate-100 transition cursor-pointer"
                >
                  রিসেট
                </button>
              )}
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-900/75">
            <span>টিপস: অর্ডার কনফার্মেশনের কোড বা ১১ ডিজিটের মোবাইল নম্বর দিন।</span>
            {activeQuery && (
              <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-bold text-emerald-950">
                খোঁজা হচ্ছে: {activeQuery}
              </span>
            )}
          </div>
        </div>

        {/* Status / Results */}
        {loading ? (
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-8 text-center text-sm font-bold text-emerald-900/75 shadow-sm">
            অর্ডার স্ট্যাটাস লোড হচ্ছে...
          </div>
        ) : trackingBlocked ? (
          <div className="rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-50 via-white to-emerald-50 p-5 text-center space-y-1.5 shadow-sm">
            <p className="text-sm sm:text-base font-black text-emerald-950">
              এই Order Code বা ফোন নম্বরের লাইভ ট্র্যাকিং সার্ভার আপাতত লগইন ছাড়া ব্লকড আছে।
            </p>
            <p className="text-xs sm:text-sm text-emerald-900/80">
              কাস্টমারের লগইন লাগবে না—ব্যাকএন্ডে পাবলিক ট্র্যাকিং চালু করলেই Pending / Confirmed / Shipped / Delivered দেখাবে।
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm font-bold text-red-700">
            {error}
          </div>
        ) : !activeQuery ? (
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-7 text-center space-y-1.5 shadow-sm">
            <p className="text-base font-black text-emerald-950">
              আপনার Order Code বা ফোন নম্বর লিখুন
            </p>
            <p className="text-xs sm:text-sm text-emerald-900/75">
              গোপনীয়তার স্বার্থে পেজ রিফ্রেশ করলে আগের অর্ডারের তথ্য স্বয়ংক্রিয়ভাবে দেখানো হয় না।
            </p>
          </div>
        ) : displayedOrders.length === 0 ? (
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-7 text-center space-y-2 shadow-sm">
            <p className="text-base font-black text-emerald-950">
              কোনো অর্ডার পাওয়া যায়নি।
            </p>
            <p className="text-xs sm:text-sm text-emerald-900/75">
              অর্ডার করার পর প্রাপ্ত Order Code অথবা ফোন নম্বর লিখে আবার চেষ্টা করুন।
            </p>
            <div className="pt-1">
              <Link
                href="/products"
                className="inline-flex items-center rounded-xl bg-emerald-950 px-4 py-2 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition"
              >
                শপিং শুরু করুন →
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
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
              const items = Array.isArray(order?.items) ? order.items : [];

              return (
                <div
                  key={id}
                  className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-sm hover:shadow-md transition space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg border border-amber-400/50 bg-emerald-950 px-2.5 py-1 text-xs font-black text-amber-300">
                          #{badge}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(badge)}
                          className="rounded-lg border border-emerald-950/15 bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-emerald-950 hover:bg-amber-100 transition cursor-pointer"
                        >
                          {copiedCode === badge ? "কপি হয়েছে ✓" : "কোড কপি"}
                        </button>
                        <span className="text-sm sm:text-base font-black text-emerald-950">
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
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                      এই অর্ডারটি বাতিল (CANCELLED) করা হয়েছে।
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {TRACKER_STEPS.map((step, stepIdx) => {
                        const done = stepIdx <= currentIdx;
                        return (
                          <div key={step.key} className="space-y-1.5">
                            <div
                              className={`h-2.5 rounded-full transition-all ${
                                done
                                  ? "bg-gradient-to-r from-emerald-700 to-amber-500"
                                  : "bg-emerald-950/10"
                              }`}
                            />
                            <div
                              className={`text-center text-[10px] sm:text-xs font-extrabold ${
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

                  {items.length > 0 && (
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5">
                      <p className="text-[11px] font-extrabold text-emerald-950">
                        অর্ডারকৃত আইটেম ({items.length})
                      </p>
                      <div className="space-y-1">
                        {items.map((item: any, itemIdx: number) => {
                          const unitPrice = Number(
                            item?.unitPrice ??
                              item?.price ??
                              item?.product?.price ??
                              0
                          );
                          const qty = Number(item?.quantity || 1);
                          return (
                            <div
                              key={item?.id || item?.productId || itemIdx}
                              className="flex items-center justify-between gap-2 text-xs text-slate-700"
                            >
                              <span className="truncate font-medium">
                                {item?.name || item?.product?.name || "প্রোডাক্ট"} × {qty}
                              </span>
                              <span className="shrink-0 font-bold text-emerald-950">
                                ৳{(unitPrice * qty).toLocaleString()}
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
      </div>
    </div>
  );
}