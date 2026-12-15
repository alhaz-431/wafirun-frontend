"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api, getToken } from "@/lib/api";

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

export default function CustomerOrdersPage() {
  const apiAny = api as any;
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    try {
      const NOTIFY_KEY = "wafiran_customer_notifications_v1";
      const raw = localStorage.getItem(NOTIFY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setNotifications(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadMyOrders() {
      setLoading(true);
      setErrorMsg("");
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
        if (typeof apiAny.getMyOrders === "function") {
          res = await apiAny.getMyOrders(token);
        } else if (typeof apiAny.getOrders === "function") {
          res = await apiAny.getOrders(token);
        } else {
          const response = await fetch(`${baseUrl}/orders`, { headers });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            throw new Error(data?.message || "অর্ডার তালিকা আনা যায়নি।");
          }
          res = data;
        }

        if (active) {
          setOrders(extractOrdersList(res));
        }
      } catch (err: any) {
        if (active) {
          setErrorMsg(err?.message || "অর্ডার লোড করতে সমস্যা হয়েছে।");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMyOrders();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-6 py-6 sm:py-9 space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 p-5 sm:p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
            ✦ Wafi Ran Order Tracker
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl font-black">আমার অর্ডারসমূহ</h1>
          <p className="mt-1 text-xs text-emerald-100/85">
            আপনার করা অর্ডারগুলোর বর্তমান অবস্থা এবং আপডেট নিচে দেখুন।
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-black text-emerald-950 hover:bg-amber-300 transition shrink-0"
        >
          আরও শপিং করুন →
        </Link>
      </div>

      {notifications.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 space-y-2">
          <p className="text-xs font-black text-emerald-950">
            সাম্প্রতিক অর্ডার নোটিফিকেশন
          </p>
          <ul className="space-y-1.5 text-xs text-slate-800">
            {notifications.slice(0, 3).map((n) => (
              <li
                key={n.id}
                className="rounded-xl bg-white border border-amber-200/70 px-3 py-2"
              >
                {n.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white p-8 text-center text-sm font-bold text-slate-600">
          আপনার অর্ডারগুলো লোড হচ্ছে...
        </div>
      ) : errorMsg ? (
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center space-y-3">
          <p className="text-sm font-bold text-red-700">{errorMsg}</p>
          <Link
            href="/"
            className="inline-block rounded-xl bg-emerald-950 px-4 py-2 text-xs font-bold text-amber-300"
          >
            হোম পেজে ফিরুন
          </Link>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white p-10 text-center space-y-4">
          <p className="text-base font-extrabold text-slate-800">
            এখনো কোনো অর্ডার পাওয়া যায়নি।
          </p>
          <Link
            href="/"
            className="inline-block rounded-xl bg-emerald-950 px-5 py-2.5 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition"
          >
            প্রোডাক্ট দেখুন
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order, idx) => {
            const oid = getOrderId(order) || String(idx + 1);
            const badge = formatOrderBadge(order);
            const status = String(order?.status || "PENDING").toUpperCase();
            const total = Number(
              order?.totalAmount ?? order?.total ?? order?.grandTotal ?? 0
            );
            const items = getOrderItems(order);

            return (
              <div
                key={oid}
                className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-2xs space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg bg-emerald-950 px-3 py-1 text-xs font-black text-amber-300">
                      #{badge}
                    </span>
                    <span className="text-sm font-black text-emerald-950">
                      মোট: ৳{total.toLocaleString()}
                    </span>
                  </div>

                  <span
                    className={`rounded-xl border px-3 py-1 text-xs font-extrabold ${getStatusBadge(
                      status
                    )}`}
                  >
                    {status}
                  </span>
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