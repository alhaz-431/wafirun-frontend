"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useStore } from "@/context/StoreContext";
import { api } from "@/lib/api";

export default function CheckoutPage() {
  const { cart, subtotal, updateQty, removeFromCart, clearCart, user } =
    useStore();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState<"INSIDE_DHAKA" | "OUTSIDE_DHAKA">(
    "INSIDE_DHAKA"
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successOrderNo, setSuccessOrderNo] = useState("");

  useEffect(() => {
    if (user?.name && !customerName) {
      setCustomerName(user.name);
    }
    if (user?.phone && !phone) {
      setPhone(user.phone);
    }
  }, [user, customerName, phone]);

  const deliveryCharge = zone === "INSIDE_DHAKA" ? 60 : 120;
  const total = subtotal + deliveryCharge;

  async function handleOrder(e: React.FormEvent) {
    e.preventDefault();

    if (!user) {
      setError("অর্ডার কনফার্ম করতে আগে উপরের লগইন বাটন থেকে অ্যাকাউন্টে লগইন করুন।");
      return;
    }

    if (cart.length === 0) {
      setError("আপনার ব্যাগ খালি। অন্তত একটি পণ্য যোগ করুন।");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const res = await api.createOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        district: district.trim(),
        address: address.trim(),
        deliveryZone: zone,
        paymentMethod: "COD",
        items: cart.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
      });

      const orderCode =
        res.data?.orderNo || res.data?.id || res.data?.order?.orderNo || "CONFIRMED";
      setSuccessOrderNo(String(orderCode));
      clearCart();
    } catch (err: any) {
      setError(err?.message || "অর্ডার সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold text-emerald-950">চেকআউট</h1>
            <p className="text-xs text-slate-600 mt-0.5">
              ক্যাশ অন ডেলিভারিতে (COD) দ্রুত অর্ডার সম্পন্ন করুন
            </p>
          </div>
          <Link
            href="/"
            className="text-xs font-bold text-emerald-800 hover:underline"
          >
            ← কেনাকাটা চালিয়ে যান
          </Link>
        </div>

        {successOrderNo ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm space-y-4 max-w-xl mx-auto">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 text-xl font-extrabold">
              ✓
            </div>
            <h2 className="text-xl font-extrabold text-emerald-950">
              আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে!
            </h2>
            <p className="text-sm text-slate-700">
              অর্ডার নম্বর:{" "}
              <span className="font-bold text-emerald-900">#{successOrderNo}</span>
            </p>
            <p className="text-xs text-slate-500">
              আমাদের টিম শীঘ্রই আপনার নম্বরে যোগাযোগ করে ডেলিভারি নিশ্চিত করবে।
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="inline-block rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-900"
              >
                হোম পেজে ফিরুন
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Cart Summary */}
            <div className="lg:col-span-5 rounded-2xl border bg-white p-5 shadow-xs h-fit space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h2 className="font-bold text-sm text-slate-900">
                  আপনার ব্যাগ ({cart.length} আইটেম)
                </h2>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-[11px] font-semibold text-red-600 hover:underline"
                  >
                    ব্যাগ খালি করুন
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="py-6 text-center space-y-3">
                  <p className="text-xs text-slate-500">
                    আপনার ব্যাগে কোনো পণ্য নেই।
                  </p>
                  <Link
                    href="/"
                    className="inline-block rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                  >
                    পণ্য দেখুন
                  </Link>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {cart.map((item) => {
                    const unitPrice =
                      item.product.discountPrice ?? item.product.price;
                    const lineTotal = unitPrice * item.quantity;
                    return (
                      <div
                        key={item.product.id}
                        className="flex items-center justify-between gap-2 border-b pb-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 truncate">
                            {item.product.name}
                          </p>
                          <p className="text-slate-500 mt-0.5">
                            ৳{unitPrice} × {item.quantity} ={" "}
                            <span className="font-semibold text-slate-700">
                              ৳{lineTotal}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              updateQty(item.product.id, item.quantity - 1)
                            }
                            className="h-6 w-6 rounded border text-slate-700 hover:bg-slate-100"
                          >
                            -
                          </button>
                          <span className="w-5 text-center font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQty(item.product.id, item.quantity + 1)
                            }
                            className="h-6 w-6 rounded border text-slate-700 hover:bg-slate-100"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product.id)}
                            className="ml-1 rounded px-1.5 py-0.5 text-red-600 hover:bg-red-50"
                            title="সরান"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2 border-t pt-3 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>সাবটোটাল</span>
                  <span className="font-semibold text-slate-900">৳{subtotal}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    ডেলিভারি চার্জ (
                    {zone === "INSIDE_DHAKA" ? "ঢাকার ভেতরে" : "ঢাকার বাইরে"})
                  </span>
                  <span className="font-semibold text-slate-900">
                    ৳{deliveryCharge}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-2 text-sm font-extrabold text-emerald-950">
                  <span>সর্বমোট (COD)</span>
                  <span>৳{total}</span>
                </div>
              </div>
            </div>

            {/* Delivery Form */}
            <form
              onSubmit={handleOrder}
              className="lg:col-span-7 rounded-2xl border bg-white p-5 shadow-xs space-y-4 h-fit"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <h2 className="font-bold text-sm text-slate-900">
                  ডেলিভারি তথ্য
                </h2>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
                  Cash on Delivery
                </span>
              </div>

              {!user && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  অর্ডার সম্পন্ন করতে আগে অ্যাকাউন্টে লগইন করুন। উপরের{" "}
                  <span className="font-bold">লগইন</span> বাটনে ক্লিক করে লগইন
                  অথবা রেজিস্টার করতে পারেন।
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    আপনার নাম *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="সম্পূর্ণ নাম লিখুন"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ফোন নম্বর *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="017XXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ডেলিভারি জোন *
                  </label>
                  <select
                    value={zone}
                    onChange={(e) =>
                      setZone(e.target.value as "INSIDE_DHAKA" | "OUTSIDE_DHAKA")
                    }
                    className="w-full rounded-xl border px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    <option value="INSIDE_DHAKA">ঢাকার ভেতরে (৳60)</option>
                    <option value="OUTSIDE_DHAKA">ঢাকার বাইরে (৳120)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    জেলা *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: Dhaka, Khagrachhari, Chattogram"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  সম্পূর্ণ ঠিকানা *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="বাড়ি/হোল্ডিং নম্বর, রোড, এলাকা ও থানা উল্লেখ করুন"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || cart.length === 0}
                className="w-full rounded-xl bg-emerald-800 py-3 text-sm font-bold text-white hover:bg-emerald-900 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
              >
                {submitting
                  ? "অর্ডার পাঠানো হচ্ছে..."
                  : `অর্ডার কনফার্ম করুন (৳${total})`}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}