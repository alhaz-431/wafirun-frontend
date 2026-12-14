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
  return String(order?.id ?? order?._id ?? "");
}

function getCustomerInfo(order: any) {
  const name =
    order?.customerName ||
    order?.name ||
    order?.user?.name ||
    order?.shippingAddress?.name ||
    "কাস্টমার";
  const phone =
    order?.phone ||
    order?.customerPhone ||
    order?.user?.phone ||
    order?.shippingAddress?.phone ||
    "";
  const address =
    order?.address ||
    order?.shippingAddress?.address ||
    order?.deliveryAddress ||
    "";
  return { name, phone, address };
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

export default function AdminOrdersPage() {
  const apiAny = api as any;

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function loadOrders() {
    setLoading(true);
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
      console.error("Failed to load orders:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function handleStatusChange(order: any, nextStatus: string) {
    const id = getOrderId(order);
    if (!id) return;

    setUpdatingId(id);
    setMsg(null);

    try {
      const token = getToken();
      const baseUrl =
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1";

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
      setMsg({
        type: "ok",
        text: `অর্ডার #${id.slice(-6)} এর স্ট্যাটাস "${nextStatus}" করা হয়েছে।`,
      });
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "স্ট্যাটাস আপডেটে সমস্যা হয়েছে।",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <AdminShell
      title="অর্ডার ও কাস্টমার লিস্ট"
      subtitle="কোন কাস্টমার কোন প্রোডাক্ট অর্ডার দিয়েছে এবং অর্ডার এখন কোন অবস্থায় আছে"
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

      <div className="rounded-2xl border bg-white p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-emerald-950">
            মোট অর্ডার ({orders.length})
          </h2>
          <button
            type="button"
            onClick={loadOrders}
            className="rounded-lg border px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            রিফ্রেশ
          </button>
        </div>

        {loading ? (
          <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
            অর্ডার লোড হচ্ছে...
          </p>
        ) : orders.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
            এখনো কোনো অর্ডার পাওয়া যায়নি।
          </p>
        ) : (
          <div className="space-y-4">
            {orders.map((order, idx) => {
              const oid = getOrderId(order) || String(idx + 1);
              const customer = getCustomerInfo(order);
              const items = getOrderItems(order);
              const currentStatus = String(order?.status || "PENDING").toUpperCase();
              const total = Number(order?.totalAmount ?? order?.total ?? 0);

              return (
                <div
                  key={oid}
                  className="rounded-2xl border p-4 space-y-3 bg-slate-50/40"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-extrabold text-emerald-950">
                        অর্ডার #{oid.slice(-6)} •{" "}
                        <span className="text-emerald-800">৳{total}</span>
                      </p>
                      <p className="text-xs font-semibold text-slate-700">
                        কাস্টমার: {customer.name}
                        {customer.phone ? ` (${customer.phone})` : ""}
                      </p>
                      {customer.address && (
                        <p className="text-xs text-slate-500">
                          ঠিকানা: {customer.address}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-white border px-2.5 py-1 text-xs font-bold text-slate-700">
                        অবস্থা: {currentStatus}
                      </span>
                      <select
                        disabled={updatingId === oid}
                        value={currentStatus}
                        onChange={(e) => handleStatusChange(order, e.target.value)}
                        aria-label="অর্ডারের অবস্থা পরিবর্তন করুন"
                        className="rounded-xl border bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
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
                  <div className="rounded-xl bg-white border p-3 space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-500">
                      অর্ডারকৃত প্রোডাক্টসমূহ:
                    </p>
                    {items.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        আইটেমের বিস্তারিত তথ্য নেই।
                      </p>
                    ) : (
                      <ul className="divide-y text-xs">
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
                              className="flex items-center justify-between py-1.5"
                            >
                              <span className="font-semibold text-slate-800">
                                {pName} × {qty}
                              </span>
                              <span className="font-bold text-slate-600">
                                ৳{unitPrice * qty}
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