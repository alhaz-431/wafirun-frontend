"use client";

import React, { useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

function getEntityId(item: any): string {
  return String(item?.id ?? item?._id ?? "");
}

function getProductName(item: any): string {
  return String(item?.title ?? item?.name ?? "Unnamed Product");
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("ছবি পড়া যায়নি।"));
      }
    };
    reader.onerror = () => reject(new Error("ছবি লোড করতে সমস্যা হয়েছে।"));
    reader.readAsDataURL(file);
  });
}

export default function AdminProductsPage() {
  const apiAny = api as any;

  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [categoryId, setCategoryId] = useState("");
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function loadCatalogAndSales() {
    setLoading(true);
    try {
      const token = getToken();
      const baseUrl =
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1";

      const [prodRes, catRes, ordRes] = await Promise.allSettled([
        api.getProducts(),
        api.getCategories(),
        typeof apiAny.getOrders === "function"
          ? apiAny.getOrders(token)
          : fetch(`${baseUrl}/orders`, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            }).then((r) => r.json()),
      ]);

      if (prodRes.status === "fulfilled") {
        const prods =
          (prodRes.value as any)?.data?.products ||
          (prodRes.value as any)?.data?.data ||
          (Array.isArray((prodRes.value as any)?.data)
            ? (prodRes.value as any).data
            : []);
        setProducts(Array.isArray(prods) ? prods : []);
      }

      if (catRes.status === "fulfilled") {
        const cats =
          (catRes.value as any)?.data?.categories ||
          (catRes.value as any)?.data?.data ||
          (Array.isArray((catRes.value as any)?.data)
            ? (catRes.value as any).data
            : []);
        const catList = Array.isArray(cats) ? cats : [];
        setCategories(catList);
        if (catList.length > 0 && !categoryId) {
          setCategoryId(getEntityId(catList[0]));
        }
      }

      if (ordRes.status === "fulfilled") {
        const ords =
          (ordRes.value as any)?.data?.orders ||
          (ordRes.value as any)?.data?.data ||
          (Array.isArray((ordRes.value as any)?.data)
            ? (ordRes.value as any).data
            : []);
        setOrders(Array.isArray(ords) ? ords : []);
      }
    } catch (err) {
      console.error("Failed to load products:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCatalogAndSales();
  }, []);

  async function handleImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    setMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMsg({ type: "err", text: "শুধুমাত্র ছবি সিলেক্ট করুন।" });
      return;
    }

    const maxBytes = 1.5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setMsg({
        type: "err",
        text: "ছবির সাইজ ১.৫ MB-এর কম রাখুন।",
      });
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setImage(dataUrl);
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "ছবি সিলেক্ট করতে সমস্যা হয়েছে।",
      });
    }
  }

  const soldCountMap = useMemo(() => {
    const map = new Map<string, number>();

    const validOrders = orders.filter(
      (o) => String(o?.status || "").toUpperCase() !== "CANCELLED"
    );

    for (const order of validOrders) {
      const items =
        order?.items ||
        order?.orderItems ||
        order?.products ||
        order?.cartItems ||
        [];
      if (!Array.isArray(items)) continue;

      for (const item of items) {
        const pid = String(
          item?.productId ?? item?.product?.id ?? item?.product?._id ?? item?.id ?? ""
        );
        const pname = String(
          item?.product?.title ??
            item?.product?.name ??
            item?.title ??
            item?.name ??
            ""
        )
          .trim()
          .toLowerCase();
        const qty = Number(item?.quantity ?? item?.qty ?? 1) || 1;

        if (pid) {
          map.set(`id:${pid}`, (map.get(`id:${pid}`) || 0) + qty);
        }
        if (pname) {
          map.set(`name:${pname}`, (map.get(`name:${pname}`) || 0) + qty);
        }
      }
    }

    return map;
  }, [orders]);

  function getSoldCount(prod: any): number {
    const pid = getEntityId(prod);
    const pname = getProductName(prod).trim().toLowerCase();
    return (
      (pid ? soldCountMap.get(`id:${pid}`) : 0) ||
      (pname ? soldCountMap.get(`name:${pname}`) : 0) ||
      Number(prod?.soldCount ?? prod?.sold ?? 0) ||
      0
    );
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setSubmitting(true);

    try {
      const token = getToken();
      const numPrice = Number(price);
      const numStock = Number(stock || 0);

      if (!title.trim() || Number.isNaN(numPrice) || numPrice <= 0) {
        throw new Error("সঠিক প্রোডাক্টের নাম এবং মূল্য দিন।");
      }

      const payload: Record<string, any> = {
        title: title.trim(),
        name: title.trim(),
        price: numPrice,
        stock: Number.isNaN(numStock) ? 0 : numStock,
        description: description.trim(),
      };

      if (categoryId) {
        payload.categoryId = categoryId;
      }

      if (image) {
        payload.image = image;
        payload.images = [image];
      }

      if (typeof apiAny.createProduct === "function") {
        await apiAny.createProduct(payload, token);
      } else {
        const baseUrl =
          process.env.NEXT_PUBLIC_API_URL ||
          "https://wafiranbackend-1.onrender.com/api/v1";
        const res = await fetch(`${baseUrl}/products`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || "প্রোডাক্ট তৈরি করা যায়নি।");
        }
      }

      setTitle("");
      setPrice("");
      setStock("10");
      setImage("");
      setDescription("");
      setMsg({ type: "ok", text: "নতুন প্রোডাক্ট সফলভাবে যুক্ত হয়েছে।" });
      await loadCatalogAndSales();
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "প্রোডাক্ট যুক্ত করতে সমস্যা হয়েছে।",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const totalSoldUnits = useMemo(() => {
    return products.reduce((sum, p) => sum + getSoldCount(p), 0);
  }, [products, soldCountMap]);

  return (
    <AdminShell
      title="প্রোডাক্ট ও বিক্রির হিসাব"
      subtitle="নতুন প্রোডাক্ট যোগ করুন, প্রোডাক্ট লিস্ট ও কোনটা কত বিক্রি হয়েছে দেখুন"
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

      {/* Top Mini Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-6">
        <div className="rounded-2xl border bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">মোট প্রোডাক্ট</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-950">
            {products.length}
          </p>
        </div>
        <div className="rounded-2xl border bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">
            মোট বিক্রি হওয়া ইউনিট
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-800">
            {totalSoldUnits} টি
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Add Product Form */}
        <form
          onSubmit={handleCreateProduct}
          className="lg:col-span-5 rounded-2xl border bg-white p-5 shadow-2xs space-y-3.5"
        >
          <h2 className="text-base font-extrabold text-emerald-950">
            নতুন প্রোডাক্ট যুক্ত করুন
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              প্রোডাক্টের নাম *
            </label>
            <input
              type="text"
              required
              placeholder="যেমন: প্রিমিয়াম পাঞ্জাবি"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                মূল্য (৳) *
              </label>
              <input
                type="number"
                required
                min={1}
                placeholder="1250"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                স্টক সংখ্যা
              </label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ক্যাটাগরি
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">ক্যাটাগরি নির্বাচন করুন</option>
              {categories.map((cat, idx) => {
                const cid = getEntityId(cat) || String(idx);
                return (
                  <option key={cid} value={cid}>
                    {cat.name}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Click to open gallery */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ছবি সিলেক্ট করুন
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-emerald-600 hover:bg-emerald-50/40 transition">
              {image ? (
                <div className="space-y-2">
                  <img
                    src={image}
                    alt="Preview"
                    className="mx-auto h-28 w-28 rounded-lg object-cover border"
                  />
                  <span className="block text-xs font-bold text-emerald-800">
                    ছবি বদলাতে আবার ক্লিক করুন
                  </span>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700">
                    ক্লিক করে গ্যালারি থেকে ছবি নিন
                  </p>
                  <p className="text-[11px] text-slate-500">
                    JPG, PNG, WebP (সর্বোচ্চ ১.৫ MB)
                  </p>
                </div>
              )}

              <input
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="hidden"
              />
            </label>

            {image && (
              <button
                type="button"
                onClick={() => setImage("")}
                className="mt-1.5 text-xs font-bold text-red-600 hover:underline"
              >
                ছবি বাদ দিন
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              বিবরণ
            </label>
            <textarea
              rows={3}
              placeholder="প্রোডাক্ট সম্পর্কে সংক্ষিপ্ত বিবরণ"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:bg-slate-300 transition"
          >
            {submitting ? "সেভ হচ্ছে..." : "প্রোডাক্ট যুক্ত করুন"}
          </button>
        </form>

        {/* Product List + Sold Count */}
        <div className="lg:col-span-7 rounded-2xl border bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-emerald-950">
              প্রোডাক্ট তালিকা ও বিক্রি ({products.length})
            </h2>
            <button
              type="button"
              onClick={loadCatalogAndSales}
              className="rounded-lg border px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              রিফ্রেশ
            </button>
          </div>

          {loading ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              প্রোডাক্ট লোড হচ্ছে...
            </p>
          ) : products.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              এখনো কোনো প্রোডাক্ট যুক্ত করা হয়নি।
            </p>
          ) : (
            <div className="divide-y">
              {products.map((prod, idx) => {
                const sold = getSoldCount(prod);
                return (
                  <div
                    key={getEntityId(prod) || idx}
                    className="flex flex-col gap-2 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-800">
                        {getProductName(prod)}
                      </p>
                      <p className="text-xs text-slate-500">
                        স্টক: {prod.stock ?? 0} • বিক্রি হয়েছে:{" "}
                        <span className="font-bold text-emerald-800">
                          {sold} টি
                        </span>
                      </p>
                    </div>
                    <span className="font-extrabold text-emerald-900">
                      ৳{prod.price}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}