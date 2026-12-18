"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";

type OrderStatus = "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | string;

const STEPS = [
  { key: "PENDING", label: "Pending" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
];

function getStepIndex(status: OrderStatus): number {
  const normalized = String(status || "PENDING").toUpperCase();
  const idx = STEPS.findIndex((s) => s.key === normalized);
  return idx === -1 ? 0 : idx;
}

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchOrders(phoneQuery = "") {
    setLoading(true);
    setError("");
    try {
      const q = phoneQuery.trim()
        ? `phone=${encodeURIComponent(phoneQuery.trim())}`
        : "";
      const res: any = await api.getMyOrders(q);
      const list = Array.isArray(res?.data)
        ? res.data
        : res?.data?.orders || [];
      setOrders(Array.isArray(list) ? list : []);
    } catch (err: any) {
      setError(err?.message || "অর্ডার লোড করা যায়নি");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchOrders(phone);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-emerald-950">Order Tracker</h1>
          <p className="text-xs text-emerald-900/75">
            অ্যাডমিন স্ট্যাটাস আপডেট করলে এখানে Pending, Confirmed, Shipped ও Delivered দেখাবে
          </p>
        </div>
        <Link
          href="/"
          className="rounded-xl border border-emerald-950/20 px-3 py-1.5 text-xs font-bold text-emerald-950"
        >
          হোমে ফিরুন
        </Link>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="অর্ডারের ফোন নম্বর দিন (ঐচ্ছিক)"
          className="flex-1 rounded-xl border border-emerald-950/20 px-3.5 py-2 text-sm outline-none focus:border-emerald-700"
        />
        <button
          type="submit"
          className="rounded-xl bg-emerald-950 px-4 py-2 text-xs font-extrabold text-amber-300"
        >
          খুঁজুন
        </button>
      </form>

      {loading ? (
        <div className="rounded-2xl border border-emerald-950/10 p-6 text-center text-sm text-emerald-900/70">
          অর্ডার স্ট্যাটাস লোড হচ্ছে...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {error}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-emerald-950/10 p-6 text-center text-sm text-emerald-900/70">
          কোনো অর্ডার পাওয়া যায়নি।
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order: any) => {
            const id = String(order?.id ?? order?._id ?? "");
            const status = String(order?.status || "PENDING").toUpperCase();
            const currentIdx = getStepIndex(status);

            return (
              <div
                key={id}
                className="rounded-2xl border border-emerald-950/15 bg-white p-4 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-emerald-900/70">
                      Order #{order?.orderNumber || id.slice(-6)}
                    </div>
                    <div className="text-sm font-black text-emerald-950">
                      ৳{Number(order?.totalAmount ?? order?.total ?? 0)}
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-950 px-3 py-1 text-[11px] font-extrabold text-amber-300">
                    {status}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {STEPS.map((step, idx) => {
                    const done = idx <= currentIdx;
                    return (
                      <div key={step.key} className="space-y-1.5">
                        <div
                          className={`h-2 rounded-full ${
                            done ? "bg-emerald-700" : "bg-emerald-950/10"
                          }`}
                        />
                        <div
                          className={`text-[10px] font-extrabold text-center ${
                            done ? "text-emerald-950" : "text-emerald-900/40"
                          }`}
                        >
                          {step.label}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}