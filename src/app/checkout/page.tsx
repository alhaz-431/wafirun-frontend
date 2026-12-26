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
    <div className="overflow-x-clip bg-gradient-to-b from-emerald-950/[0.05] via-slate-50 to-amber-50/40">
      <main className="mx-auto max-w-6xl px-3 sm:px-5 pt-4 sm:pt-8 pb-4 sm:pb-7">
        {/* Brand Header Banner */}
        <div className="mb-4 sm:mb-6 rounded-2xl border border-amber-400/45 bg-gradient-to-r from-[#022c22] via-emerald-950 to-[#064e3b] p-3.5 sm:p-6 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <img
                src="/logo.png"
                alt="WafiRan"
                className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-xl border border-amber-400/50 bg-emerald-950/90 p-1 object-contain shadow-sm"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-amber-300">
                  <span>✦ WafiRan Express Checkout</span>
                </div>
                <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white">
                  অর্ডার চেকআউট
                </h1>
                <p className="text-[11px] sm:text-xs text-emerald-100/90 leading-snug">
                  লগইন ছাড়াই দ্রুত ক্যাশ অন ডেলিভারি (COD) অর্ডার সম্পন্ন করুন
                </p>
              </div>
            </div>

            <Link
              href="/#products"
              className="inline-flex items-center justify-center rounded-xl border border-amber-400/55 bg-amber-400/10 px-3.5 py-2 text-[11px] sm:text-xs font-extrabold text-amber-300 hover:bg-amber-400 hover:text-emerald-950 transition shrink-0 w-full sm:w-auto"
            >
              ← কেনাকাটা চালিয়ে যান
            </Link>
          </div>
        </div>

        {successOrderNo ? (
          <div className="rounded-3xl border-2 border-amber-400/55 bg-white p-5 sm:p-8 text-center shadow-lg space-y-4 max-w-xl mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#022c22] text-amber-300 text-2xl font-black shadow-sm ring-4 ring-amber-400/25">
              ✓
            </div>
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-amber-700">
              Order Confirmed
            </p>
            <h2 className="text-lg sm:text-2xl font-black text-emerald-950">
              আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে!
            </h2>

            <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-b from-emerald-950/[0.04] to-amber-50/40 p-3.5 sm:p-4 text-left space-y-3">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-950/15 bg-white px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-emerald-900/75">
                    Order Code
                  </p>
                  <p className="text-sm sm:text-base font-black tracking-wider text-emerald-950 break-all">
                    {successOrderNo}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(successOrderNo, "code")}
                  className="rounded-lg bg-[#022c22] px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition cursor-pointer shrink-0"
                >
                  {copiedKey === "code" ? "কপি হয়েছে ✓" : "কপি করুন"}
                </button>
              </div>

              {successPhone && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-950/15 bg-white px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-emerald-900/75">
                      ফোন নম্বর
                    </p>
                    <p className="text-xs sm:text-sm font-extrabold tracking-wide text-emerald-950 break-all">
                      {successPhone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(successPhone, "phone")}
                    className="rounded-lg border border-amber-400/60 bg-amber-50 px-3 py-1.5 text-[11px] sm:text-xs font-extrabold text-emerald-950 hover:bg-amber-400 transition cursor-pointer shrink-0"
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
                থেকে আপনার পণ্যের আপডেট দেখতে পারবেন।
              </p>
            </div>

            <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <Link
                href="/"
                className="w-full sm:w-auto text-center rounded-xl border border-emerald-950/25 bg-white px-5 py-2.5 text-xs font-extrabold text-emerald-950 hover:bg-emerald-50 transition"
              >
                হোম পেজে ফিরুন
              </Link>
              <Link
                href={`/orders?code=${encodeURIComponent(successOrderNo)}`}
                className="w-full sm:w-auto text-center rounded-xl bg-gradient-to-r from-[#022c22] via-emerald-950 to-emerald-900 px-6 py-2.5 text-xs font-black text-amber-300 border border-amber-400/40 hover:brightness-110 transition"
              >
                ট্র্যাক করুন →
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-12 items-start">
            {/* Cart Summary Card */}
            <div className="lg:col-span-5 min-w-0 rounded-2xl border border-emerald-950/15 bg-white p-3.5 sm:p-5 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-emerald-950/10 pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400 ring-2 ring-[#022c22]" />
                  <h2 className="font-extrabold text-xs sm:text-sm text-[#022c22] truncate">
                    আপনার ব্যাগ ({safeCart.length} আইটেম)
                  </h2>
                </div>
                {safeCart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="rounded-lg border border-red-200 bg-red-50/70 px-2 py-1 text-[10px] sm:text-[11px] font-bold text-red-700 hover:bg-red-100 transition cursor-pointer shrink-0"
                  >
                    ব্যাগ খালি করুন
                  </button>
                )}
              </div>

              {safeCart.length === 0 ? (
                <div className="py-7 text-center space-y-3">
                  <p className="text-xs font-medium text-slate-600">
                    আপনার ব্যাগে কোনো পণ্য নেই।
                  </p>
                  <Link
                    href="/#products"
                    className="inline-block rounded-xl bg-[#022c22] px-5 py-2.5 text-xs font-extrabold text-amber-300 border border-amber-400/40 hover:bg-emerald-900 transition"
                  >
                    পণ্য দেখুন
                  </Link>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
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
                        className="flex flex-col gap-2 rounded-xl border border-emerald-950/10 bg-emerald-950/[0.02] p-2.5 sm:p-3 text-xs min-w-0"
                      >
                        <div className="min-w-0">
                          <p className="font-extrabold text-[#022c22] break-words leading-snug">
                            {productObj?.name || item.name || "Product"}
                          </p>
                          {(item.selectedSize || item.selectedColor) && (
                            <p className="text-[10px] sm:text-[11px] text-amber-700 font-bold mt-0.5 break-words">
                              {[item.selectedSize, item.selectedColor]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          )}
                          <p className="text-slate-700 mt-1 flex flex-wrap items-center gap-1 text-[11px] tabular-nums">
                            <span>৳{unitPrice.toLocaleString()}</span>
                            {hasOfferCut && (
                              <span className="text-[10px] text-slate-400 line-through">
                                ৳{basePrice.toLocaleString()}
                              </span>
                            )}
                            <span>× {qty} =</span>
                            <span className="font-black text-[#022c22]">
                              ৳{lineTotal.toLocaleString()}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-emerald-950/10">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => updateQty(pid, qty - 1)}
                              className="h-7 w-7 rounded-lg border border-emerald-950/20 bg-white font-black text-[#022c22] hover:border-amber-400 hover:bg-amber-50 transition cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-black text-[#022c22] tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(pid, qty + 1)}
                              className="h-7 w-7 rounded-lg border border-emerald-950/20 bg-white font-black text-[#022c22] hover:border-amber-400 hover:bg-amber-50 transition cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(pid)}
                            className="rounded-lg px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 transition cursor-pointer"
                            title="সরান"
                          >
                            ✕ সরান
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2 border-t border-emerald-950/15 pt-3 text-xs tabular-nums">
                <div className="flex items-center justify-between gap-2 text-slate-700">
                  <span>সাবটোটাল</span>
                  <span className="font-extrabold text-[#022c22] shrink-0">
                    ৳{effectiveSubtotal.toLocaleString()}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex items-center justify-between gap-2 text-emerald-800 font-bold">
                    <span>অফার ছাড়</span>
                    <span className="shrink-0">
                      -৳{discountAmount.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 text-slate-700">
                  <span className="leading-snug">
                    ডেলিভারি (
                    {zone === "INSIDE_MYMENSINGH"
                      ? "ময়মনসিংহ"
                      : "বাইরে"}
                    )
                  </span>
                  <span className="font-extrabold text-[#022c22] shrink-0">
                    ৳{deliveryCharge.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-[#022c22] to-emerald-900 px-3.5 py-3 text-xs sm:text-sm font-black text-white border border-amber-400/40">
                  <span className="text-emerald-100 shrink-0">সর্বমোট (COD)</span>
                  <span className="text-sm sm:text-base text-amber-300 shrink-0">
                    ৳{total.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Delivery Form Card */}
            <form
              onSubmit={handleOrder}
              className="lg:col-span-7 min-w-0 rounded-2xl border border-emerald-950/15 bg-white p-3.5 sm:p-6 shadow-sm space-y-3.5 sm:space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-950/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#022c22] ring-2 ring-amber-400" />
                  <h2 className="font-extrabold text-xs sm:text-sm text-[#022c22]">
                    ডেলিভারি তথ্য
                  </h2>
                </div>
                <span className="rounded-full border border-amber-400/60 bg-amber-400/15 px-2.5 py-1 text-[10px] sm:text-[11px] font-extrabold text-[#022c22]">
                  ✦ Cash on Delivery
                </span>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-3 sm:gap-3.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="block text-xs font-extrabold text-[#022c22] mb-1.5">
                    আপনার নাম *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="সম্পূর্ণ নাম লিখুন"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-emerald-950/20 bg-emerald-950/[0.02] px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-[#022c22] transition"
                  />
                </div>

                <div className="min-w-0">
                  <label className="block text-xs font-extrabold text-[#022c22] mb-1.5">
                    ফোন নম্বর *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="017XXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-emerald-950/20 bg-emerald-950/[0.02] px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-[#022c22] transition"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:gap-3.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="block text-xs font-extrabold text-[#022c22] mb-1.5">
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
                    className="w-full min-w-0 rounded-xl border border-emerald-950/20 bg-white px-3 py-2.5 text-xs sm:text-sm font-bold text-[#022c22] focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-[#022c22] transition"
                  >
                    <option value="INSIDE_MYMENSINGH">
                      ময়মনসিংহের ভেতরে (৳60)
                    </option>
                    <option value="OUTSIDE_MYMENSINGH">
                      ময়মনসিংহের বাইরে (৳120)
                    </option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="block text-xs font-extrabold text-[#022c22] mb-1.5">
                    জেলা *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: Mymensingh, Khagrachhari, Dhaka"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full min-w-0 rounded-xl border border-emerald-950/20 bg-emerald-950/[0.02] px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-[#022c22] transition"
                  />
                </div>
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-extrabold text-[#022c22] mb-1.5">
                  সম্পূর্ণ ঠিকানা *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="বাড়ি/হোল্ডিং নম্বর, রোড, এলাকা ও থানা উল্লেখ করুন"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-emerald-950/20 bg-emerald-950/[0.02] px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-[#022c22] transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || safeCart.length === 0}
                aria-busy={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-[#022c22] via-emerald-950 to-[#064e3b] py-3.5 px-4 text-xs sm:text-sm font-black text-amber-300 border border-amber-400/60 shadow-sm hover:from-amber-400 hover:via-amber-300 hover:to-amber-400 hover:text-[#022c22] disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:border-transparent disabled:cursor-not-allowed transition cursor-pointer tabular-nums"
              >
                {submitting
                  ? "অর্ডার প্রসেস হচ্ছে..."
                  : `অর্ডার কনফার্ম করুন • ৳${total.toLocaleString()}`}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}