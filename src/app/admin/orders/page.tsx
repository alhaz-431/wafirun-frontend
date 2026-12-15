"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, getToken } from "@/lib/api";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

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
      return "bg-emerald-950 text-amber-300 border-emerald-950";
    case "SHIPPED":
      return "bg-teal-100 text-teal-950 border-teal-300";
    case "CANCELLED":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-amber-100 text-amber-950 border-amber-300";
  }
}

export default function AdminOrdersPage() {
  const apiAny = api as any;
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [updatingId, setUpdatingId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const baseUrl = (
    process.env.NEXT_PUBLIC_API_URL ||
    "https://wafiranbackend-1.onrender.com/api/v1"
  ).replace(/\/+$/, "");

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
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data?.message || "অ্যাডমিন অর্ডার তালিকা আনা যায়নি।");
        }
        res = data;
      }

      setOrders(extractOrdersList(res));
    } catch (err: any) {
      setErrorMsg(err?.message || "অর্ডার লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }, [apiAny, baseUrl]);

  useEffect(() => {
    loadAdminOrders();
  }, [loadAdminOrders]);

  async function handleStatusChange(orderId: string, nextStatus: string) {
    const token = getToken();
    if (!token) {
      setErrorMsg("লগইন করুন (token পাওয়া যায়নি)");
      return;
    }

    setUpdatingId(orderId);
    setErrorMsg("");
    try {
      if (typeof apiAny.updateOrderStatus === "function") {
        await apiAny.updateOrderStatus(orderId, nextStatus, token);
      } else {
        const response = await fetch(`${baseUrl}/orders/admin/${orderId}/status`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data?.message || "স্ট্যাটাস আপডেট করা যায়নি।");
        }
      }

      setOrders((prev) =>
        prev.map((o) => (getOrderId(o) === orderId ? { ...o, status: nextStatus } : o))
      );
    } catch (err: any) {
      setErrorMsg(err?.message || "স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।");
    } finally {
      setUpdatingId("");
    }
  }

  const filteredOrders =
    statusFilter === "ALL"
      ? orders
      : orders.filter(
          (o) => String(o?.status || "PENDING").toUpperCase() === statusFilter
        );

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-6 sm:py-9 space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 p-5 sm:p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
            ✦ WafiRan Admin Orders
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl font-black">
            সব কাস্টমার অর্ডার ({filteredOrders.length})
          </h1>
          <p className="mt-1 text-xs text-emerald-100/85">
            ময়মনসিংহ ও সারাদেশের সব অর্ডার দেখুন এবং স্ট্যাটাস আপডেট করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadAdminOrders}
            className="rounded-xl border border-amber-400/40 bg-emerald-950/70 px-3.5 py-2 text-xs font-extrabold text-amber-300 hover:bg-emerald-950 transition"
          >
            রিফ্রেশ
          </button>
          <Link
            href="/admin"
            className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
          >
            ← ড্যাশবোর্ড
          </Link>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {["ALL", ...ORDER_STATUSES].map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                active
                  ? "bg-emerald-950 text-amber-300 border-emerald-950"
                  : "bg-white text-slate-700 border-slate-200 hover:border-amber-400"
              }`}
            >
              {st === "ALL" ? "সব অর্ডার" : st}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white p-8 text-center text-sm font-bold text-slate-600">
          অর্ডার তালিকা লোড হচ্ছে...
        </div>
      ) : errorMsg ? (
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center space-y-3">
          <p className="text-sm font-bold text-red-700">{errorMsg}</p>
          <div className="flex items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-block rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950"
            >
              অ্যাডমিন লগইন
            </Link>
            <Link
              href="/"
              className="inline-block rounded-xl bg-emerald-950 px-4 py-2 text-xs font-bold text-amber-300"
            >
              হোম পেজে ফিরুন
            </Link>
          </div>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white p-10 text-center">
          <p className="text-sm font-extrabold text-slate-700">
            এই স্ট্যাটাসে কোনো অর্ডার পাওয়া যায়নি।
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order, idx) => {
            const oid = getOrderId(order) || String(idx + 1);
            const badge = formatOrderBadge(order);
            const status = String(order?.status || "PENDING").toUpperCase();
            const total = Number(
              order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0
            );
            const deliveryFee = Number(
              order?.deliveryFee ?? order?.shippingFee ?? 0
            );
            const customerName =
              order?.customerName || order?.user?.name || "Guest Customer";
            const phone = order?.phone || order?.user?.phone || "-";
            const district = order?.district || "-";
            const address = order?.address || "-";
            const items = getOrderItems(order);

            return (
              <div
                key={oid}
                className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-2xs space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-emerald-950 px-3 py-1 text-xs font-black text-amber-300">
                      #{badge}
                    </span>
                    <span className="text-sm font-black text-emerald-950">
                      মোট: ৳{total.toLocaleString()}
                    </span>
                    {deliveryFee > 0 && (
                      <span className="text-[11px] font-semibold text-slate-500">
                        (ডেলিভারি: ৳{deliveryFee})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-xl border px-3 py-1 text-xs font-extrabold ${getStatusBadge(
                        status
                      )}`}
                    >
                      {status}
                    </span>

                    <select
                      value={status}
                      disabled={updatingId === oid}
                      onChange={(e) => handleStatusChange(oid, e.target.value)}
                      aria-label="অর্ডার স্ট্যাটাস পরিবর্তন করুন"
                      className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-extrabold text-emerald-950 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-3 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <div>
                    <span className="text-slate-500">কাস্টমার: </span>
                    <span className="font-bold text-emerald-950">
                      {customerName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">ফোন: </span>
                    <span className="font-bold text-emerald-950">{phone}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">জেলা: </span>
                    <span className="font-bold text-emerald-950">{district}</span>
                  </div>
                  <div className="sm:col-span-3">
                    <span className="text-slate-500">ঠিকানা: </span>
                    <span className="font-semibold text-slate-800">
                      {address}
                    </span>
                  </div>
                </div>

                {items.length > 0 && (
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
                          <span className="font-semibold text-slate-800">
                            {pName} × {qty}
                            {it?.size ? ` • সাইজ: ${it.size}` : ""}
                            {it?.color ? ` • কালার: ${it.color}` : ""}
                          </span>
                          <span className="font-extrabold text-emerald-950">
                            ৳{(unitPrice * qty).toLocaleString()}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}