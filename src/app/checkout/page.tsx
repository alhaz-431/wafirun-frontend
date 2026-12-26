"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { api } from "@/lib/api";

function formatCheckoutOrderCode(order: any): string {
  const raw =
    order?.orderCode ??
    order?.code ??
    order?.orderNo ??
    order?.orderNumber ??
    order?.id ??
    order?._id;

  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return "WR-0001";
  }

  const cleaned = String(raw).trim().replace(/^#+/, "");
  if (/^wr-/i.test(cleaned)) {
    return cleaned.toUpperCase();
  }

  const num = Number(cleaned);
  if (!Number.isNaN(num) && num > 0) {
    return `WR-${String(num).padStart(4, "0")}`;
  }

  return cleaned.toUpperCase();
}

function formatCheckoutPhone(order: any, fallbackPhone?: string): string {
  const raw = String(
    order?.phone ??
      order?.customerPhone ??
      order?.user?.phone ??
      fallbackPhone ??
      ""
  ).trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) {
    return digits.slice(2);
  }
  return raw;
}

export default function CheckoutPage() {
  const {
    cart,
    subtotal,
    getItemUnitPrice,
    updateQty,
    removeFromCart,
    clearCart,
    user,
  } = useStore() as any;

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("Mymensingh");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState<"INSIDE_MYMENSINGH" | "OUTSIDE_MYMENSINGH">(
    "INSIDE_MYMENSINGH"
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successOrderNo, setSuccessOrderNo] = useState("");
  const [successPhone, setSuccessPhone] = useState("");
  const [copiedKey, setCopiedKey] = useState<"code" | "phone" | null>(null);

  const didPrefillRef = useRef(false);

  useEffect(() => {
    if (didPrefillRef.current) return;
    if (user?.name || user?.phone) {
      if (user?.name) {
        setCustomerName(String(user.name));
      }
      if (user?.phone) {
        setPhone(String(user.phone));
      }
      didPrefillRef.current = true;
    }
  }, [user]);

  function resolveUnitPrice(item: any): number {
    const productObj = item?.product ?? item;
    if (typeof getItemUnitPrice === "function") {
      const calculated = Number(getItemUnitPrice(productObj));
      if (!Number.isNaN(calculated) && calculated > 0) {
        return calculated;
      }
    }
    const fallback =
      productObj?.discountPrice ?? productObj?.price ?? item?.price ?? 0;
    return Number(fallback) || 0;
  }

  const safeCart = Array.isArray(cart) ? cart : [];

  const originalSubtotal = safeCart.reduce((sum: number, item: any) => {
    const productObj = item?.product ?? item;
    const basePrice = Number(productObj?.price ?? item?.price ?? 0);
    const qty = Number(item?.quantity || 1);
    return sum + basePrice * qty;
  }, 0);

  const computedSubtotal = safeCart.reduce((sum: number, item: any) => {
    const unitPrice = resolveUnitPrice(item);
    const qty = Number(item?.quantity || 1);
    return sum + unitPrice * qty;
  }, 0);

  const effectiveSubtotal =
    typeof subtotal === "number" && !Number.isNaN(subtotal) && subtotal > 0
      ? Number(subtotal)
      : computedSubtotal;

  const discountAmount = Math.max(0, originalSubtotal - effectiveSubtotal);
  const deliveryCharge = zone === "INSIDE_MYMENSINGH" ? 60 : 120;
  const total = effectiveSubtotal + deliveryCharge;

  async function handleCopy(value: string, key: "code" | "phone") {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleOrder(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const cleanName = customerName.trim();
    const cleanPhone = phone.trim();
    const cleanDistrict = district.trim();
    const cleanAddress = address.trim();

    if (!cleanName) {
      setError("অনুগ্রহ করে কাস্টমারের নাম লিখুন।");
      return;
    }

    if (!cleanPhone) {
      setError("অনুগ্রহ করে ফোন নম্বর লিখুন।");
      return;
    }

    if (!cleanAddress) {
      setError("অনুগ্রহ করে সম্পূর্ণ ঠিকানা লিখুন।");
      return;
    }

    if (safeCart.length === 0) {
      setError("আপনার ব্যাগ খালি। অন্তত একটি পণ্য যোগ করুন।");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const itemsPayload = safeCart.map((i: any) => {
        const productObj = i.product ?? i;
        const originalPrice = Number(productObj?.price ?? i.price ?? 0);
        const unitPrice = resolveUnitPrice(i);
        return {
          productId: productObj?.id ?? productObj?._id ?? i.id,
          quantity: Number(i.quantity || 1),
          originalPrice,
          unitPrice,
          ...(i.selectedSize ? { size: i.selectedSize } : {}),
          ...(i.selectedColor ? { color: i.selectedColor } : {}),
        };
      });

      const res = await api.createOrder({
        customerName: cleanName,
        phone: cleanPhone,
        district: cleanDistrict || "Mymensingh",
        address: cleanAddress,
        deliveryZone: zone,
        paymentMethod: "COD",
        subtotal: effectiveSubtotal,
        deliveryCharge,
        discountAmount,
        totalAmount: total,
        items: itemsPayload,
      });

      const resAny = res as any;
      const createdOrder =
        resAny?.data?.order ?? resAny?.data ?? resAny ?? {};
      const orderCode = formatCheckoutOrderCode(createdOrder);
      const formattedPhone = formatCheckoutPhone(createdOrder, cleanPhone);

      setSuccessOrderNo(orderCode);
      setSuccessPhone(formattedPhone);
      clearCart();
    } catch (err: any) {
      setError(err?.message || "অর্ডার সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-950/[0.04] via-slate-50 to-amber-50/30">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
        {/* Luxury Emerald & Gold Header Banner */}
        <div className="mb-7 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-5 sm:p-6 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-0.5 text-[11px] font-bold text-amber-300">
                <span>✦ WafiRan Express Checkout</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                অর্ডার চেকআউট
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/85">
                কোনো অ্যাকাউন্ট বা লগইন ছাড়াই দ্রুত ক্যাশ অন ডেলিভারিতে (COD) অর্ডার সম্পন্ন করুন
              </p>
            </div>

            <Link
              href="/#products"
              className="inline-flex items-center justify-center rounded-xl border border-amber-400/45 bg-emerald-950/70 px-4 py-2 text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition shrink-0"
            >
              ← কেনাকাটা চালিয়ে যান
            </Link>
          </div>
        </div>

        {successOrderNo ? (
          <div className="rounded-3xl border-2 border-amber-400/50 bg-white p-7 sm:p-9 text-center shadow-lg space-y-4 max-w-xl mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-950 text-amber-300 text-2xl font-black shadow-sm ring-4 ring-amber-400/25">
              ✓
            </div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-amber-600">
              Order Confirmed
            </p>
            <h2 className="text-xl sm:text-2xl font-black text-emerald-950">
              আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে!
            </h2>

            <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-b from-emerald-950/[0.04] to-amber-50/40 p-4 text-left space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-950/10 bg-white px-3.5 py-2.5">
                <div>
                  <p className="text-[11px] font-bold text-emerald-900/70">
                    Order Code
                  </p>
                  <p className="text-base font-black tracking-wider text-emerald-950">
                    {successOrderNo}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(successOrderNo, "code")}
                  className="rounded-lg bg-emerald-950 px-3 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition cursor-pointer"
                >
                  {copiedKey === "code" ? "কপি হয়েছে ✓" : "কপি করুন"}
                </button>
              </div>

              {successPhone && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-950/10 bg-white px-3.5 py-2.5">
                  <div>
                    <p className="text-[11px] font-bold text-emerald-900/70">
                      ফোন নম্বর
                    </p>
                    <p className="text-sm font-extrabold tracking-wide text-emerald-950">
                      {successPhone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(successPhone, "phone")}
                    className="rounded-lg border border-emerald-950/20 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-950 hover:bg-amber-100 transition cursor-pointer"
                  >
                    {copiedKey === "phone" ? "কপি হয়েছে ✓" : "কপি করুন"}
                  </button>
                </div>
              )}

              <p className="text-center text-xs font-semibold text-emerald-950/85 leading-relaxed">
                কোড কপি করে{" "}
                <span className="font-extrabold text-emerald-900">
                  অর্ডার পেজ
                </span>{" "}
                থেকে আপনার পণ্যের কী অবস্থায় আছে তা দেখতে পারবেন।
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className="inline-block rounded-xl border border-emerald-900/20 bg-white px-5 py-2.5 text-xs font-extrabold text-emerald-950 hover:bg-slate-50 transition"
              >
                হোম পেজে ফিরুন
              </Link>
              <Link
                href={`/orders?code=${encodeURIComponent(successOrderNo)}`}
                className="inline-block rounded-xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 px-6 py-2.5 text-xs font-black text-amber-300 shadow-xs hover:opacity-95 transition"
              >
                ট্র্যাক করুন →
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-7 lg:grid-cols-12">
            {/* Cart Summary Card */}
            <div className="lg:col-span-5 rounded-2xl border border-emerald-900/15 bg-white p-5 sm:p-6 shadow-sm h-fit space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-emerald-950/20" />
                  <h2 className="font-extrabold text-sm text-emerald-950">
                    আপনার ব্যাগ ({safeCart.length} আইটেম)
                  </h2>
                </div>
                {safeCart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="rounded-lg px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 transition cursor-pointer"
                  >
                    ব্যাগ খালি করুন
                  </button>
                )}
              </div>

              {safeCart.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-xs font-medium text-slate-500">
                    আপনার ব্যাগে কোনো পণ্য নেই।
                  </p>
                  <Link
                    href="/#products"
                    className="inline-block rounded-xl bg-emerald-950 px-5 py-2.5 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition"
                  >
                    পণ্য দেখুন
                  </Link>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {safeCart.map((item: any, idx: number) => {
                    const productObj = item.product ?? item;
                    const pid = productObj?.id ?? productObj?._id ?? item.id;
                    const basePrice = Number(
                      productObj?.price ?? item.price ?? 0
                    );
                    const unitPrice = resolveUnitPrice(item);
                    const hasOfferCut = basePrice > 0 && unitPrice < basePrice;
                    const qty = Number(item.quantity || 1);
                    const lineTotal = unitPrice * qty;

                    return (
                      <div
                        key={`${pid}-${item.selectedSize || ""}-${item.selectedColor || ""}-${idx}`}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-extrabold text-emerald-950 truncate">
                            {productObj?.name || item.name || "Product"}
                          </p>
                          {(item.selectedSize || item.selectedColor) && (
                            <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
                              {[item.selectedSize, item.selectedColor]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          )}
                          <p className="text-slate-600 mt-1 flex flex-wrap items-center gap-1">
                            <span>৳{unitPrice.toLocaleString()}</span>
                            {hasOfferCut && (
                              <span className="text-[10px] text-slate-400 line-through">
                                ৳{basePrice.toLocaleString()}
                              </span>
                            )}
                            <span>× {qty} =</span>
                            <span className="font-extrabold text-emerald-900">
                              ৳{lineTotal.toLocaleString()}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQty(pid, qty - 1)}
                            className="h-7 w-7 rounded-lg border border-slate-200 bg-white font-bold text-emerald-950 hover:border-amber-400 hover:bg-amber-50 transition cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-6 text-center font-black text-emerald-950">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(pid, qty + 1)}
                            className="h-7 w-7 rounded-lg border border-slate-200 bg-white font-bold text-emerald-950 hover:border-amber-400 hover:bg-amber-50 transition cursor-pointer"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(pid)}
                            className="ml-1 rounded-lg px-2 py-1 font-bold text-red-600 hover:bg-red-50 transition cursor-pointer"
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

              <div className="space-y-2.5 border-t border-slate-200/80 pt-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>সাবটোটাল</span>
                  <span className="font-bold text-slate-900">
                    ৳{effectiveSubtotal.toLocaleString()}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>অফার ছাড়</span>
                    <span>-৳{discountAmount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>
                    ডেলিভারি চার্জ (
                    {zone === "INSIDE_MYMENSINGH"
                      ? "ময়মনসিংহের ভেতরে"
                      : "ময়মনসিংহের বাইরে"}
                    )
                  </span>
                  <span className="font-bold text-slate-900">
                    ৳{deliveryCharge.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-emerald-950 to-emerald-900 px-4 py-3 text-sm font-black text-white shadow-xs">
                  <span className="text-emerald-100">সর্বমোট (COD)</span>
                  <span className="text-base text-amber-300">
                    ৳{total.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Delivery Form Card */}
            <form
              onSubmit={handleOrder}
              className="lg:col-span-7 rounded-2xl border border-emerald-900/15 bg-white p-5 sm:p-6 shadow-sm space-y-4 h-fit"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-800 ring-2 ring-amber-400" />
                  <h2 className="font-extrabold text-sm text-emerald-950">
                    ডেলিভারি তথ্য
                  </h2>
                </div>
                <span className="rounded-full border border-amber-400/50 bg-amber-400/15 px-3 py-1 text-[11px] font-extrabold text-emerald-950">
                  ✦ Cash on Delivery
                </span>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                    আপনার নাম *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="সম্পূর্ণ নাম লিখুন"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                    ফোন নম্বর *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="017XXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
                  />
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                    ডেলিভারি জোন *
                  </label>
                  <select
                    value={zone}
                    onChange={(e) =>
                      setZone(
                        e.target.value as
                          | "INSIDE_MYMENSINGH"
                          | "OUTSIDE_MYMENSINGH"
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-emerald-950 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
                  >
                    <option value="INSIDE_MYMENSINGH">
                      ময়মনসিংহের ভেতরে (৳60)
                    </option>
                    <option value="OUTSIDE_MYMENSINGH">
                      ময়মনসিংহের বাইরে (৳120)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                    জেলা *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: Mymensingh, Khagrachhari, Dhaka"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                  সম্পূর্ণ ঠিকানা *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="বাড়ি/হোল্ডিং নম্বর, রোড, এলাকা ও থানা উল্লেখ করুন"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || safeCart.length === 0}
                aria-busy={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 py-3.5 text-sm font-black text-emerald-950 shadow-sm hover:brightness-105 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition cursor-pointer"
              >
                {`অর্ডার কনফার্ম করুন • সর্বমোট ৳${total.toLocaleString()}`}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}