"use client";

import React, { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

function getOrderId(order: any): string {
  return String(order?.id ?? order?._id ?? order?.orderNumber ?? "");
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
  const shortId = getOrderId(order).slice(-6) || "ORDER";
  const total = Number(
    order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0
  );
  return `আসসালামু আলাইকুম ${customerName}, আপনার অর্ডার (#${shortId}, মোট ৳${total.toLocaleString()}) কনফার্ম করা হয়েছে। শীঘ্রই আপনার সাথে যোগাযোগ করা হবে। ধন্যবাদ — Wafi Ran`;
}

export default function AdminOrdersPage() {
  const apiAny = api as any;

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [lastDispatchInfo, setLastDispatchInfo] = useState<{
    phone: string;
    waUrl: string;
    smsUrl: string;
    message: string;
  } | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function loadOrders() {
    setLoading(true);
    setMsg(null);
    try {
      const token = getToken();
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      let res: any;
      if (typeof apiAny.getOrders === "function") {
        res = await apiAny.getOrders(token);
      } else {
        const response = await fetch(`${baseUrl}/orders`, {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            data?.message || `অর্ডার আনা যায়নি (Status: ${response.status})`
          );
        }
        res = data;
      }

      if (res && res.success === false) {
        throw new Error(res?.message || "অর্ডার লোড করতে সমস্যা হয়েছে।");
      }

      const list = extractOrdersList(res);
      setOrders(list);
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

    setUpdatingId(id);
    setMsg(null);

    try {
      const token = getToken();
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      if (typeof apiAny.updateOrderStatus === "function") {
        await apiAny.updateOrderStatus(id, { status: nextStatus }, token);
      } else {
        const res = await fetch(`${baseUrl}/orders/${id}/status`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: nextStatus }),
        });

        if (!res.ok) {
          const fallbackRes = await fetch(`${baseUrl}/orders/${id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ status: nextStatus }),
          });
          const fallbackData = await fallbackRes.json().catch(() => ({}));
          if (!fallbackRes.ok) {
            throw new Error(
              fallbackData?.message || "অর্ডারের স্ট্যাটাস আপডেট করা যায়নি।"
            );
          }
        }
      }

      setOrders((prev) =>
        prev.map((item) =>
          getOrderId(item) === id ? { ...item, status: nextStatus } : item
        )
      );

      if (nextStatus === "CONFIRMED") {
        notifyCustomerConfirmation(order);
        setMsg({
          type: "ok",
          text: `অর্ডার #${id.slice(-6)} কনফার্ম করা হয়েছে। কাস্টমারের জন্য কনফার্মেশন মেসেজ প্রস্তুত হয়েছে।`,
        });
      } else {
        setMsg({
          type: "ok",
          text: `অর্ডার #${id.slice(-6)} এর অবস্থা "${nextStatus}" করা হয়েছে।`,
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

  const pendingCount = orders.filter(
    (o) => String(o?.status || "PENDING").toUpperCase() === "PENDING"
  ).length;
  const confirmedCount = orders.filter(
    (o) => String(o?.status || "").toUpperCase() === "CONFIRMED"
  ).length;
  const deliveredCount = orders.filter(
    (o) => String(o?.status || "").toUpperCase() === "DELIVERED"
  ).length;

  const filteredOrders =
    statusFilter === "ALL"
      ? orders
      : orders.filter(
          (o) => String(o?.status || "PENDING").toUpperCase() === statusFilter
        );

  return (
    <AdminShell
      title="অর্ডার ও কাস্টমার লিস্ট"
      subtitle="কাস্টমারের চেকআউট তথ্য, অর্ডারের বর্তমান অবস্থা ও কনফার্মেশন মেসেজ ম্যানেজ করুন"
    >
      {/* Brand Emerald Header Banner */}
      <div className="mb-5 rounded-2xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 p-5 text-white shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-200">
              Wafi Ran Order Management
            </p>
            <h2 className="mt-1 text-lg font-extrabold">
              কাস্টমার অর্ডার ও স্ট্যাটাস কন্ট্রোল
            </h2>
            <p className="mt-0.5 text-xs text-emerald-100/90">
              চেকআউটে দেওয়া কাস্টমারের সব তথ্য দেখুন, অর্ডার কনফার্ম করুন এবং সাথে সাথে মেসেজ পাঠান
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center sm:min-w-[270px]">
            <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-xs border border-white/15">
              <p className="text-[11px] font-semibold text-emerald-100">মোট</p>
              <p className="mt-0.5 text-lg font-extrabold text-white">
                {orders.length}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-xs border border-white/15">
              <p className="text-[11px] font-semibold text-emerald-100">
                পেন্ডিং
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-amber-200">
                {pendingCount}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 px-3 py-2 backdrop-blur-xs border border-white/15">
              <p className="text-[11px] font-semibold text-emerald-100">
                কনফার্মড
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-emerald-200">
                {confirmedCount + deliveredCount}
              </p>
            </div>
          </div>
        </div>
      </div>

      {msg && (
        <div
          className={`mb-4 rounded-xl border p-3.5 text-xs font-bold ${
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
        <div className="mb-5 rounded-2xl border border-emerald-700/30 bg-emerald-50/80 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-emerald-950">
              কাস্টমার কনফার্মেশন মেসেজ প্রস্তুত{" "}
              {lastDispatchInfo.phone ? `(${lastDispatchInfo.phone})` : ""}
            </p>
            <button
              type="button"
              onClick={() => setLastDispatchInfo(null)}
              className="rounded-lg px-2 py-1 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
            >
              বন্ধ করুন
            </button>
          </div>

          <p className="rounded-xl border border-emerald-200 bg-white p-3 text-xs leading-relaxed text-slate-800">
            {lastDispatchInfo.message}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={lastDispatchInfo.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-950 transition"
            >
              WhatsApp-এ মেসেজ পাঠান
            </a>
            <a
              href={lastDispatchInfo.smsUrl}
              className="rounded-xl border border-emerald-800 bg-white px-3.5 py-2 text-xs font-bold text-emerald-950 hover:bg-emerald-100/60 transition"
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
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              মেসেজ কপি করুন
            </button>
          </div>
        </div>
      )}

      {/* Filter & Orders Container */}
      <div className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-2xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["ALL", ...ORDER_STATUSES] as const).map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-emerald-900 text-white shadow-2xs"
                      : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
                  }`}
                >
                  {st === "ALL" ? `সব (${orders.length})` : st}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={loadOrders}
            className="self-start sm:self-auto rounded-xl border border-emerald-800/30 bg-emerald-50/50 px-3.5 py-1.5 text-xs font-bold text-emerald-950 hover:bg-emerald-100/70 transition"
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
            এই অবস্থায় কোনো অর্ডার পাওয়া যায়নি।
          </p>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order, idx) => {
              const oid = getOrderId(order) || String(idx + 1);
              const customer = getCustomerDetails(order);
              const items = getOrderItems(order);
              const currentStatus = String(
                order?.status || "PENDING"
              ).toUpperCase();
              const total = Number(
                order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0
              );

              return (
                <div
                  key={oid}
                  className="rounded-2xl border border-emerald-900/15 bg-gradient-to-b from-emerald-50/35 to-white p-4 sm:p-5 space-y-3.5 transition hover:border-emerald-700/40"
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    {/* Customer & Checkout Details */}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-emerald-900 px-2.5 py-0.5 text-xs font-extrabold text-white">
                          অর্ডার #{oid.slice(-6)}
                        </span>
                        <span className="text-sm font-extrabold text-emerald-950">
                          মোট: ৳{total.toLocaleString()}
                        </span>
                      </div>

                      <p className="pt-1 text-xs font-bold text-slate-900">
                        কাস্টমার: {customer.name}
                        {customer.phone ? ` • ফোন: ${customer.phone}` : ""}
                      </p>
                      {customer.email && (
                        <p className="text-xs text-slate-600">
                          ইমেইল: {customer.email}
                        </p>
                      )}
                      {customer.fullAddress && (
                        <p className="text-xs text-slate-700">
                          ঠিকানা: {customer.fullAddress}
                        </p>
                      )}
                      <p className="text-xs font-medium text-emerald-900/80">
                        পেমেন্ট মাধ্যম: {customer.paymentMethod}
                      </p>
                      {customer.note && (
                        <p className="mt-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 inline-block">
                          নোট: {customer.note}
                        </p>
                      )}
                    </div>

                    {/* Status & Confirm Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold ${getStatusBadgeClass(
                          currentStatus
                        )}`}
                      >
                        অবস্থা: {currentStatus}
                      </span>

                      {currentStatus !== "CONFIRMED" && (
                        <button
                          type="button"
                          disabled={updatingId === oid}
                          onClick={() => handleStatusUpdate(order, "CONFIRMED")}
                          className="rounded-xl bg-emerald-900 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-emerald-950 disabled:bg-slate-300 transition"
                        >
                          {updatingId === oid
                            ? "কনফার্ম হচ্ছে..."
                            : "অর্ডার কনফার্ম করুন"}
                        </button>
                      )}

                      <select
                        disabled={updatingId === oid}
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
                    </div>
                  </div>

                  {/* Ordered Items */}
                  <div className="rounded-xl border border-emerald-900/10 bg-white p-3.5 space-y-1.5">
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
                              className="flex items-center justify-between py-2"
                            >
                              <span className="font-semibold text-slate-800">
                                {pName} × {qty}
                              </span>
                              <span className="font-extrabold text-emerald-900">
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
          </div>
        )}
      </div>
    </AdminShell>
  );
}