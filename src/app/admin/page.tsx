"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { AdminSummary, Category, Order, Product } from "@/types";
import { useStore } from "@/context/StoreContext";

export default function AdminPage() {
  const { user, loadingUser } = useStore();
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [insights, setInsights] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  const [catName, setCatName] = useState("");
  const [prodName, setProdName] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodDiscount, setProdDiscount] = useState("");
  const [prodCost, setProdCost] = useState("");
  const [prodStock, setProdStock] = useState("10");
  const [prodCatId, setProdCatId] = useState("");
  const [prodImg, setProdImg] = useState("");

  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [invTitle, setInvTitle] = useState("");
  const [invAmount, setInvAmount] = useState("");
  const [marqueeText, setMarqueeText] = useState("");

  async function loadAdminData() {
    try {
      const [sumRes, insRes, prodRes, catRes, ordRes, usrRes] = await Promise.all([
        api.getSummary(),
        api.getInsights().catch(() => ({ data: null })),
        api.getAdminProducts().catch(() => api.getProducts()),
        api.getCategories(),
        api.getAdminOrders().catch(() => ({ data: [] })),
        api.getUsers(1, 20).catch(() => ({ data: [] })),
      ]);

      setSummary(sumRes.data);
      setInsights(insRes.data);
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : prodRes.data?.products || []);
      const cats = Array.isArray(catRes.data) ? catRes.data : catRes.data?.categories || [];
      setCategories(cats);
      if (cats[0] && !prodCatId) setProdCatId(cats[0].id);
      setOrders(Array.isArray(ordRes.data) ? ordRes.data : ordRes.data?.orders || []);
      setCustomers(Array.isArray(usrRes.data) ? usrRes.data : []);
    } catch (e: any) {
      setMsg(e.message || "ডেটা লোড করা যায়নি");
    }
  }

  useEffect(() => {
    if (!loadingUser && user?.role === "ADMIN") {
      loadAdminData();
    }
  }, [user, loadingUser]);

  if (loadingUser) return <div className="p-8 text-sm">লোড হচ্ছে...</div>;
  if (!user || user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-xl p-8 text-center space-y-3">
        <p className="text-sm text-red-600">এই পেজটি শুধু অ্যাডমিনের জন্য।</p>
        <Link href="/" className="inline-block rounded-lg bg-emerald-800 px-4 py-2 text-xs text-white">
          হোমে ফিরে লগইন করুন
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-extrabold text-emerald-950">Wafi Ran অ্যাডমিন</h1>
          <Link href="/" className="text-xs font-bold text-emerald-800 underline">
            স্টোর দেখুন
          </Link>
        </div>
        {msg && (
          <span className="rounded-lg bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
            {msg}
          </span>
        )}
      </div>

      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-500">Net Cash in Hand</p>
            <p className="text-xl font-extrabold text-emerald-900">৳{summary.netCashInHand}</p>
          </div>
          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-500">Gross Profit</p>
            <p className="text-xl font-extrabold text-emerald-700">
              ৳{insights?.profit?.grossProfit ?? 0}
            </p>
          </div>
          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-500">Total Expense</p>
            <p className="text-xl font-extrabold text-red-700">৳{summary.totalExpense}</p>
          </div>
          <div className="rounded-xl border bg-white p-4">
            <p className="text-xs text-slate-500">Stock Value</p>
            <p className="text-xl font-extrabold text-amber-700">৳{summary.stockValue}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await api.createProduct({
              name: prodName,
              description: prodName,
              price: Number(prodPrice),
              discountPrice: prodDiscount ? Number(prodDiscount) : undefined,
              costPrice: Number(prodCost || 0),
              stock: Number(prodStock || 0),
              categoryId: prodCatId || undefined,
              images: prodImg ? [prodImg] : [],
              isActive: true,
            });
            setProdName("");
            setProdPrice("");
            setProdDiscount("");
            setProdCost("");
            setProdImg("");
            setMsg("নতুন পণ্য যোগ হয়েছে");
            loadAdminData();
          }}
          className="rounded-xl border bg-white p-5 space-y-3"
        >
          <h2 className="font-bold text-sm">নতুন পণ্য যোগ</h2>
          <input
            type="text"
            required
            placeholder="পণ্যের নাম"
            value={prodName}
            onChange={(e) => setProdName(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              required
              placeholder="বিক্রয়মূল্য"
              value={prodPrice}
              onChange={(e) => setProdPrice(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="ডিসকাউন্ট"
              value={prodDiscount}
              onChange={(e) => setProdDiscount(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="ক্রয়মূল্য"
              value={prodCost}
              onChange={(e) => setProdCost(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="স্টক"
              value={prodStock}
              onChange={(e) => setProdStock(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
            />
            <select
              value={prodCatId}
              onChange={(e) => setProdCatId(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              <option value="">ক্যাটাগরি</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            placeholder="ছবির পাথ বা URL (যেমন /banner.png)"
            value={prodImg}
            onChange={(e) => setProdImg(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-bold text-white">
            পণ্য সেভ করুন
          </button>
        </form>

        <div className="space-y-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.createCategory({ name: catName.trim() });
              setCatName("");
              setMsg("ক্যাটাগরি যোগ হয়েছে");
              loadAdminData();
            }}
            className="rounded-xl border bg-white p-4 flex gap-2"
          >
            <input
              type="text"
              required
              placeholder="ক্যাটাগরির নাম"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="flex-1 rounded-lg border px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-bold text-white">
              ক্যাটাগরি
            </button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.addExpense({ title: expTitle, amount: Number(expAmount) });
              setExpTitle("");
              setExpAmount("");
              setMsg("খরচ যোগ হয়েছে");
              loadAdminData();
            }}
            className="rounded-xl border bg-white p-4 flex gap-2"
          >
            <input
              type="text"
              required
              placeholder="খরচের বিবরণ"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              className="flex-1 rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              placeholder="টাকা"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              className="w-28 rounded-lg border px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white">
              খরচ
            </button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.addInvestment({ title: invTitle, amount: Number(invAmount) });
              setInvTitle("");
              setInvAmount("");
              setMsg("বিনিয়োগ যোগ হয়েছে");
              loadAdminData();
            }}
            className="rounded-xl border bg-white p-4 flex gap-2"
          >
            <input
              type="text"
              required
              placeholder="বিনিয়োগের বিবরণ"
              value={invTitle}
              onChange={(e) => setInvTitle(e.target.value)}
              className="flex-1 rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              placeholder="টাকা"
              value={invAmount}
              onChange={(e) => setInvAmount(e.target.value)}
              className="w-28 rounded-lg border px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white">
              ইনভেস্ট
            </button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.createMarquee({ text: marqueeText, isActive: true });
              setMarqueeText("");
              setMsg("মার্কি যুক্ত হয়েছে");
            }}
            className="rounded-xl border bg-white p-4 flex gap-2"
          >
            <input
              type="text"
              required
              placeholder="মার্কি মেসেজ"
              value={marqueeText}
              onChange={(e) => setMarqueeText(e.target.value)}
              className="flex-1 rounded-lg border px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white">
              মার্কি
            </button>
          </form>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border bg-white p-5 space-y-2">
          <h2 className="font-bold text-sm">অর্ডারসমূহ ({orders.length})</h2>
          {orders.map((o) => (
            <div key={o.id} className="flex items-center justify-between border-b py-2 text-xs">
              <div>
                <p className="font-bold">#{o.orderNo} — {o.customerName}</p>
                <p className="text-slate-500">৳{o.total}</p>
              </div>
              <select
                value={o.status}
                onChange={async (e) => {
                  await api.updateOrderStatus(o.id, e.target.value);
                  setMsg("স্ট্যাটাস আপডেট হয়েছে");
                  loadAdminData();
                }}
                className="rounded border px-2 py-1 text-xs"
              >
                {["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="rounded-xl border bg-white p-5 space-y-2">
          <h2 className="font-bold text-sm">কাস্টমারসমূহ ({customers.length})</h2>
          {customers.map((c) => (
            <div key={c.id} className="flex items-center justify-between border-b py-2 text-xs">
              <div>
                <p className="font-bold">{c.name} ({c.phone})</p>
                <p className="text-slate-500">
                  অর্ডার: {c.orders ?? 0} • মোট: ৳{c.totalSpent ?? 0} • {c.status}
                </p>
              </div>
              <button
                onClick={async () => {
                  const next = c.status === "BANNED" ? "ACTIVE" : "BANNED";
                  await api.updateUserStatus(c.id, next);
                  loadAdminData();
                }}
                className="rounded border px-2 py-1 text-xs font-semibold"
              >
                {c.status === "BANNED" ? "আনব্যান" : "ব্যান"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border bg-white p-5 space-y-2">
        <h2 className="font-bold text-sm">পণ্যসমূহ ({products.length})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
          {products.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-lg border p-2.5">
              <div>
                <p className="font-bold">{p.name}</p>
                <p className="text-slate-500">
                  ৳{p.discountPrice ?? p.price} • স্টক: {p.stock}
                </p>
              </div>
              <button
                onClick={async () => {
                  await api.deleteProduct(p.id);
                  loadAdminData();
                }}
                className="text-red-600 font-semibold"
              >
                ডিলিট
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
