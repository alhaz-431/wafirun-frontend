"use client";

import React, { useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

const PAGE_SIZE = 10;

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
  const rawDate =
    order?.createdAt ||
    order?.created_at ||
    order?.orderDate ||
    order?.date ||
    order?.updatedAt ||
    null;
  if (!rawDate) return null;
  const parsed = new Date(rawDate);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isSameCalendarMonth(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
  );
}

function formatBanglaDate(date: Date | null): string {
  if (!date) return "";
  try {
    return date.toLocaleDateString("bn-BD", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return date.toLocaleDateString();
  }
}

function formatOrderDateTime(order: any): string {
  const d = getOrderDate(order);
  if (!d) return "তারিখ উল্লেখ নেই";
  try {
    return d.toLocaleString("bn-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return d.toLocaleString();
  }
}

function getCustomerDetails(order: any) {
  const name =
    order?.customerName ||
    order?.fullName ||
    order?.name ||
    order?.shippingAddress?.fullName ||
    order?.shippingAddress?.name ||
    order?.customer?.name ||
    order?.user?.name ||
    "কাস্টমার";

  const phone =
    order?.phone ||
    order?.customerPhone ||
    order?.mobile ||
    order?.shippingAddress?.phone ||
    order?.customer?.phone ||
    order?.user?.phone ||
    "";

  const email =
    order?.email ||
    order?.customerEmail ||
    order?.shippingAddress?.email ||
    order?.user?.email ||
    "";

  const city =
    order?.city ||
    order?.district ||
    order?.shippingAddress?.city ||
    order?.shippingAddress?.district ||
    "";

  const streetAddress =
    order?.address ||
    order?.deliveryAddress ||
    order?.shippingAddress?.address ||
    order?.shippingAddress?.street ||
    order?.customer?.address ||
    "";

  const fullAddress = [streetAddress, city].filter(Boolean).join(", ");

  const note =
    order?.note ||
    order?.deliveryNote ||
    order?.customerNote ||
    order?.shippingAddress?.note ||
    "";

  const paymentMethod =
    order?.paymentMethod || order?.payment?.method || "Cash on Delivery";

  return { name, phone, email, fullAddress, note, paymentMethod };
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

function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  return `880${digits}`;
}

function buildConfirmationMessage(order: any, customerName: string): string {
  const badge = formatOrderBadge(order);
  const total = Number(
    order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0
  );
  return `আসসালামু আলাইকুম ${customerName}, আপনার অর্ডার (#${badge}, মোট ৳${total.toLocaleString()}) কনফার্ম করা হয়েছে। শীঘ্রই আপনার সাথে যোগাযোগ করা হবে। ধন্যবাদ — Wafi Ran`;
}

export default function AdminOrdersPage() {
  const apiAny = api as any;

  const [now, setNow] = useState<Date | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lastDispatchInfo, setLastDispatchInfo] = useState<{
    phone: string;
    waUrl: string;
    smsUrl: string;
    message: string;
  } | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    setNow(new Date());
  }, []);

  async function loadOrders() {
    setLoading(true);
    setMsg(null);
    try {
      const token = getToken();
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      let res: any;
      if (typeof apiAny.getAdminOrders === "function") {
        res = await apiAny.getAdminOrders(token);
      } else if (typeof apiAny.getOrders === "function") {
        res = await apiAny.getOrders(token);
      } else {
        const adminRes = await fetch(`${baseUrl}/orders/admin/all`, {
          headers,
        });
        const adminData = await adminRes.json().catch(() => ({}));

        if (adminRes.ok) {
          res = adminData;
        } else if (adminRes.status === 404) {
          const fallbackRes = await fetch(`${baseUrl}/orders`, { headers });
          const fallbackData = await fallbackRes.json().catch(() => ({}));
          if (!fallbackRes.ok) {
            throw new Error(
              fallbackData?.message ||
                `অর্ডার আনা যায়নি (Status: ${fallbackRes.status})`
            );
          }
          res = fallbackData;
        } else {
          throw new Error(
            adminData?.message || `অর্ডার আনা যায়নি (Status: ${adminRes.status})`
          );
        }
      }

      if (res && res.success === false) {
        throw new Error(res?.message || "অর্ডার লোড করতে সমস্যা হয়েছে।");
      }

      const list = extractOrdersList(res);
      setOrders(list);
      setVisibleCount(PAGE_SIZE);
    } catch (err: any) {
      console.error("Failed to load orders:", err);
      setOrders([]);
      setMsg({
        type: "err",
        text: err?.message || "অর্ডার লোড করতে সমস্যা হয়েছে।",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  function notifyCustomerConfirmation(order: any) {
    const customer = getCustomerDetails(order);
    const messageText = buildConfirmationMessage(order, customer.name);
    const cleanPhone = normalizePhoneForWhatsApp(customer.phone);

    try {
      const NOTIFY_KEY = "wafiran_customer_notifications_v1";
      const existingRaw = localStorage.getItem(NOTIFY_KEY);
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      const updated = [
        {
          id: `${Date.now()}`,
          orderId: getOrderId(order),
          customerName: customer.name,
          phone: customer.phone,
          message: messageText,
          createdAt: new Date().toISOString(),
        },
        ...(Array.isArray(existing) ? existing : []),
      ];
      localStorage.setItem(NOTIFY_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("wafiran-order-confirmed"));
    } catch {
      // ignore storage errors
    }

    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`
      : `https://wa.me/?text=${encodeURIComponent(messageText)}`;
    const smsUrl = customer.phone
      ? `sms:${customer.phone}?body=${encodeURIComponent(messageText)}`
      : `sms:?body=${encodeURIComponent(messageText)}`;

    setLastDispatchInfo({
      phone: customer.phone,
      waUrl,
      smsUrl,
      message: messageText,
    });
  }

  async function handleStatusUpdate(order: any, nextStatus: string) {
    const id = getOrderId(order);
    if (!id) return;

    const currentStatus = String(order?.status || "PENDING").toUpperCase();
    if (currentStatus === nextStatus) return;

    setUpdatingId(id);
    setMsg(null);

    try {
      const token = getToken();
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const res = await fetch(
        `${baseUrl}/orders/admin/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok || data?.success === false) {
        const detail =
          Array.isArray(data?.errors) && data.errors.length > 0
            ? data.errors
                .map((e: any) => e?.message || e?.msg || String(e))
                .join(", ")
            : "";
        throw new Error(
          detail
            ? `${data?.message || "Validation error"}: ${detail}`
            : data?.message ||
                `অর্ডারের স্ট্যাটাস "${nextStatus}" করা যায়নি (Status: ${res.status})।`
        );
      }

      const updatedOrderFromServer = data?.data || data?.order || null;
      const finalStatus = String(
        updatedOrderFromServer?.status ?? nextStatus
      ).toUpperCase();

      setOrders((prev) =>
        prev.map((item) =>
          getOrderId(item) === id
            ? {
                ...item,
                ...(updatedOrderFromServer &&
                typeof updatedOrderFromServer === "object"
                  ? updatedOrderFromServer
                  : {}),
                status: finalStatus,
              }
            : item
        )
      );

      const badge = formatOrderBadge(order);

      if (finalStatus === "CONFIRMED") {
        notifyCustomerConfirmation({ ...order, status: finalStatus });
        setMsg({
          type: "ok",
          text: `অর্ডার #${badge} কনফার্ম করা হয়েছে। কাস্টমারের জন্য কনফার্মেশন মেসেজ প্রস্তুত হয়েছে।`,
        });
      } else {
        setMsg({
          type: "ok",
          text: `অর্ডার #${badge} এর অবস্থা "${finalStatus}" করা হয়েছে।`,
        });
      }
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "স্ট্যাটাস আপডেটে সমস্যা হয়েছে।",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDeleteOrder(order: any) {
    const id = getOrderId(order);
    if (!id) return;

    const badge = formatOrderBadge(order);
    const confirmed = window.confirm(
      `আপনি কি নিশ্চিত যে অর্ডার #${badge} ডিলিট করতে চান?`
    );
    if (!confirmed) return;

    setDeletingId(id);
    setMsg(null);

    try {
      const token = getToken();
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const res = await fetch(
        `${baseUrl}/orders/admin/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers,
        }
      );

      const data = await res.json().catch(() => ({}));

      if (!res.ok || data?.success === false) {
        throw new Error(
          data?.message ||
            `অর্ডার ডিলিট করা যায়নি (Status: ${res.status})।`
        );
      }

      setOrders((prev) => prev.filter((item) => getOrderId(item) !== id));
      setMsg({
        type: "ok",
        text: `অর্ডার #${badge} সফলভাবে ডিলিট করা হয়েছে।`,
      });
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "অর্ডার ডিলিট করতে সমস্যা হয়েছে।",
      });
    } finally {
      setDeletingId(null);
    }
  }

  function getStatusBadgeClass(status: string) {
    switch (status) {
      case "CONFIRMED":
        return "bg-emerald-100 text-emerald-950 border-emerald-300";
      case "DELIVERED":
        return "bg-emerald-900 text-white border-emerald-900";
      case "SHIPPED":
        return "bg-teal-100 text-teal-950 border-teal-300";
      case "CANCELLED":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-amber-100 text-amber-950 border-amber-300";
    }
  }

  const todayFormatted = useMemo(() => {
    return now ? formatBanglaDate(now) : "আজ";
  }, [now]);

  const currentMonthFormatted = useMemo(() => {
    if (!now) return "চলতি মাস";
    try {
      return now.toLocaleDateString("bn-BD", {
        month: "long",
        year: "numeric",
      });
    } catch {
      return `${now.getMonth() + 1}/${now.getFullYear()}`;
    }
  }, [now]);

  const todayOrdersCount = useMemo(() => {
    if (!now) return 0;
    return orders.filter((o) => {
      const d = getOrderDate(o);
      return d ? isSameCalendarDay(d, now) : false;
    }).length;
  }, [orders, now]);

  const thisMonthOrdersCount = useMemo(() => {
    if (!now) return 0;
    return orders.filter((o) => {
      const d = getOrderDate(o);
      return d ? isSameCalendarMonth(d, now) : false;
    }).length;
  }, [orders, now]);

  const allTimeOrdersCount = orders.length;

  const filteredOrders = useMemo(() => {
    if (statusFilter === "ALL") return orders;
    if (statusFilter === "TODAY") {
      if (!now) return [];
      return orders.filter((o) => {
        const d = getOrderDate(o);
        return d ? isSameCalendarDay(d, now) : false;
      });
    }
    return orders.filter(
      (o) => String(o?.status || "PENDING").toUpperCase() === statusFilter
    );
  }, [orders, statusFilter, now]);

  const displayedOrders = useMemo(() => {
    return filteredOrders.slice(0, visibleCount);
  }, [filteredOrders, visibleCount]);

  return (
    <AdminShell
      title="অর্ডার ও কাস্টমার লিস্ট"
      subtitle={`আজকের তারিখ: ${todayFormatted} • আজকের, এই মাসের ও সর্বমোট অর্ডারের হিসাব`}
    >
      {/* Brand Emerald Header Banner */}
      <div className="mb-4 sm:mb-5 rounded-2xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 p-4 sm:p-5 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-200">
              আজকের তারিখ: {todayFormatted}
            </p>
            <h2 className="mt-1 text-base sm:text-lg font-extrabold">
              কাস্টমার অর্ডার ও বিক্রির হিসাব
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100/90 leading-relaxed">
              আজ কয়টি অর্ডার হয়েছে, এই মাসে কয়টি এবং ওয়েবসাইট থেকে সর্বমোট কয়টি অর্ডার হয়েছে তা নিচে দেখুন
            </p>
          </div>

          {/* Today / This Month / All Time Order Counters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full lg:w-auto lg:min-w-[420px]">
            <div className="rounded-xl bg-white/10 px-3 py-2.5 border border-white/15">
              <p className="text-[11px] font-semibold text-emerald-100">
                আজকের অর্ডার ({todayFormatted})
              </p>
              <p className="mt-0.5 text-lg sm:text-xl font-extrabold text-amber-200">
                {todayOrdersCount} টি
              </p>
            </div>

            <div className="rounded-xl bg-white/10 px-3 py-2.5 border border-white/15">
              <p className="text-[11px] font-semibold text-emerald-100">
                এই মাসের অর্ডার ({currentMonthFormatted})
              </p>
              <p className="mt-0.5 text-lg sm:text-xl font-extrabold text-emerald-200">
                {thisMonthOrdersCount} টি
              </p>
            </div>

            <div className="rounded-xl bg-white/10 px-3 py-2.5 border border-white/15">
              <p className="text-[11px] font-semibold text-emerald-100">
                সর্বমোট অর্ডার
              </p>
              <p className="mt-0.5 text-lg sm:text-xl font-extrabold text-white">
                {allTimeOrdersCount} টি
              </p>
            </div>
          </div>
        </div>
      </div>

      {msg && (
        <div
          className={`mb-4 rounded-xl border p-3.5 text-xs font-bold break-words ${
            msg.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-950"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Confirmation Message Dispatch Box */}
      {lastDispatchInfo && (
        <div className="mb-4 sm:mb-5 rounded-2xl border border-emerald-700/30 bg-emerald-50/80 p-3.5 sm:p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-emerald-950 break-all">
              কাস্টমার কনফার্মেশন মেসেজ প্রস্তুত{" "}
              {lastDispatchInfo.phone ? `(${lastDispatchInfo.phone})` : ""}
            </p>
            <button
              type="button"
              onClick={() => setLastDispatchInfo(null)}
              className="shrink-0 rounded-lg px-2 py-1 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
            >
              বন্ধ করুন
            </button>
          </div>

          <p className="rounded-xl border border-emerald-200 bg-white p-3 text-xs leading-relaxed text-slate-800 break-words">
            {lastDispatchInfo.message}
          </p>

          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <a
              href={lastDispatchInfo.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-center rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-950 transition"
            >
              WhatsApp-এ মেসেজ পাঠান
            </a>
            <a
              href={lastDispatchInfo.smsUrl}
              className="text-center rounded-xl border border-emerald-800 bg-white px-3.5 py-2 text-xs font-bold text-emerald-950 hover:bg-emerald-100/60 transition"
            >
              SMS-এ মেসেজ পাঠান
            </a>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(lastDispatchInfo.message);
                setMsg({
                  type: "ok",
                  text: "কনফার্মেশন মেসেজ কপি করা হয়েছে।",
                });
              }}
              className="text-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              মেসেজ কপি করুন
            </button>
          </div>
        </div>
      )}

      {/* Filter & Orders Container */}
      <div className="rounded-2xl border border-emerald-900/10 bg-white p-3.5 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
            {(["ALL", "TODAY", ...ORDER_STATUSES] as const).map((st) => {
              const active = statusFilter === st;
              const label =
                st === "ALL"
                  ? `সর্বমোট (${allTimeOrdersCount})`
                  : st === "TODAY"
                  ? `আজকের (${todayOrdersCount})`
                  : st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-emerald-900 text-white shadow-2xs"
                      : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={loadOrders}
            className="w-full sm:w-auto shrink-0 rounded-xl border border-emerald-800/30 bg-emerald-50/50 px-3.5 py-1.5 text-xs font-bold text-emerald-950 hover:bg-emerald-100/70 transition"
          >
            রিফ্রেশ
          </button>
        </div>

        {loading ? (
          <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
            অর্ডার লোড হচ্ছে...
          </p>
        ) : filteredOrders.length === 0 ? (
          <p className="rounded-xl bg-emerald-50/40 border border-emerald-100 p-5 text-xs font-semibold text-slate-600 text-center">
            এই অবস্থায় কোনো অর্ডার পাওয়া যায়নি।
          </p>
        ) : (
          <div className="space-y-4">
            {displayedOrders.map((order, idx) => {
              const oid = getOrderId(order) || String(idx + 1);
              const badge = formatOrderBadge(order);
              const customer = getCustomerDetails(order);
              const items = getOrderItems(order);
              const currentStatus = String(
                order?.status || "PENDING"
              ).toUpperCase();
              const total = Number(
                order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0
              );
              const orderDateObj = getOrderDate(order);
              const isTodayOrder =
                now && orderDateObj ? isSameCalendarDay(orderDateObj, now) : false;
              const isBusy = updatingId === oid || deletingId === oid;

              return (
                <div
                  key={oid}
                  className="rounded-2xl border border-emerald-900/15 bg-gradient-to-b from-emerald-50/35 to-white p-3.5 sm:p-5 space-y-3.5 transition hover:border-emerald-700/40"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    {/* Customer & Checkout Details */}
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-emerald-900 px-2.5 py-0.5 text-xs font-extrabold text-white">
                          অর্ডার #{badge}
                        </span>
                        <span className="text-sm font-extrabold text-emerald-950">
                          মোট: ৳{total.toLocaleString()}
                        </span>
                        {isTodayOrder && (
                          <span className="rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-950">
                            আজকের অর্ডার
                          </span>
                        )}
                      </div>

                      <p className="pt-1 text-[11px] font-semibold text-emerald-900/80">
                        সময় ও তারিখ: {formatOrderDateTime(order)}
                      </p>
                      <p className="text-xs font-bold text-slate-900 break-words">
                        কাস্টমার: {customer.name}
                        {customer.phone ? ` • ফোন: ${customer.phone}` : ""}
                      </p>
                      {customer.email && (
                        <p className="text-xs text-slate-600 break-all">
                          ইমেইল: {customer.email}
                        </p>
                      )}
                      {customer.fullAddress && (
                        <p className="text-xs text-slate-700 break-words">
                          ঠিকানা: {customer.fullAddress}
                        </p>
                      )}
                      <p className="text-xs font-medium text-emerald-900/80">
                        পেমেন্ট মাধ্যম: {customer.paymentMethod}
                      </p>
                      {customer.note && (
                        <p className="mt-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 break-words inline-block">
                          নোট: {customer.note}
                        </p>
                      )}
                    </div>

                    {/* Status, Confirm, Cancel & Cross Delete Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold ${getStatusBadgeClass(
                          currentStatus
                        )}`}
                      >
                        অবস্থা: {currentStatus}
                      </span>

                      {currentStatus !== "CONFIRMED" &&
                        currentStatus !== "CANCELLED" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusUpdate(order, "CONFIRMED")
                            }
                            className="w-full sm:w-auto rounded-xl bg-emerald-900 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-emerald-950 disabled:bg-slate-300 transition"
                          >
                            {updatingId === oid
                              ? "কনফার্ম হচ্ছে..."
                              : "অর্ডার কনফার্ম করুন"}
                          </button>
                        )}

                      {currentStatus !== "CANCELLED" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusUpdate(order, "CANCELLED")}
                          className="w-full sm:w-auto rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:bg-slate-100 transition"
                        >
                          বাতিল (CANCELLED)
                        </button>
                      )}

                      <select
                        disabled={isBusy}
                        value={currentStatus}
                        onChange={(e) =>
                          handleStatusUpdate(order, e.target.value)
                        }
                        aria-label="অর্ডারের অবস্থা পরিবর্তন করুন"
                        className="rounded-xl border border-emerald-900/20 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDeleteOrder(order)}
                        title="অর্ডার ডিলিট করুন"
                        aria-label="অর্ডার ডিলিট করুন"
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-sm font-extrabold text-red-700 hover:bg-red-600 hover:text-white disabled:bg-slate-100 disabled:text-slate-400 transition"
                      >
                        {deletingId === oid ? "…" : "✕"}
                      </button>
                    </div>
                  </div>

                  {/* Ordered Items */}
                  <div className="rounded-xl border border-emerald-900/10 bg-white p-3 sm:p-3.5 space-y-1.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-900">
                      অর্ডারকৃত প্রোডাক্টসমূহ
                    </p>
                    {items.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        আইটেমের বিস্তারিত তথ্য নেই।
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 text-xs">
                        {items.map((it, i) => {
                          const pName =
                            it?.product?.title ||
                            it?.product?.name ||
                            it?.title ||
                            it?.name ||
                            "প্রোডাক্ট";
                          const qty = Number(it?.quantity ?? it?.qty ?? 1) || 1;
                          const unitPrice = Number(
                            it?.price ?? it?.product?.price ?? 0
                          );

                          return (
                            <li
                              key={it?.id || it?._id || i}
                              className="flex items-center justify-between gap-2 py-2"
                            >
                              <span className="font-semibold text-slate-800 break-words">
                                {pName} × {qty}
                              </span>
                              <span className="shrink-0 font-extrabold text-emerald-900">
                                ৳{(unitPrice * qty).toLocaleString()}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredOrders.length > visibleCount && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="rounded-xl border border-emerald-800/30 bg-emerald-50/60 px-5 py-2 text-xs font-extrabold text-emerald-950 hover:bg-emerald-100 transition"
                >
                  আরও অর্ডার দেখুন ({filteredOrders.length - visibleCount}টি বাকি)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}