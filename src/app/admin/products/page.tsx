"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { DEFAULT_WAFIRAN_CATEGORIES } from "@/components/CategoryProductBrowser";
import { api, getToken } from "@/lib/api";

const AVAILABLE_SIZES = ["S", "M", "L", "XL", "XXL"];
const ADMIN_CATEGORIES_STORAGE_KEY = "wafiran_admin_categories_v1";
const PRODUCT_CATEGORY_MAP_KEY = "wafiran_product_category_map_v1";
export const DELETED_PRODUCTS_STORAGE_KEY = "wafiran_deleted_product_ids_v1";

interface CategoryOption {
  id: string;
  name: string;
  isFromApi?: boolean;
}

function getEntityId(item: any): string {
  return String(item?.id ?? item?._id ?? "").trim();
}

function getEntityName(item: any): string {
  return String(item?.name ?? item?.title ?? "").trim();
}

function getProductName(item: any): string {
  return String(item?.title ?? item?.name ?? "Unnamed Product");
}

function readLocalCategoryMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PRODUCT_CATEGORY_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalCategoryMap(
  entries: Array<{ id?: string; name?: string; categoryName: string }>
) {
  if (typeof window === "undefined") return;
  try {
    const current = readLocalCategoryMap();
    for (const entry of entries) {
      const cat = entry.categoryName.trim();
      if (!cat) continue;
      if (entry.id) {
        current[`id:${String(entry.id).trim()}`] = cat;
      }
      if (entry.name) {
        current[`name:${String(entry.name).trim().toLowerCase()}`] = cat;
      }
    }
    localStorage.setItem(PRODUCT_CATEGORY_MAP_KEY, JSON.stringify(current));
  } catch {
    // ignore storage error
  }
}

function readAdminCategoriesFromStorage(): CategoryOption[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(ADMIN_CATEGORIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result: CategoryOption[] = [];
    for (const item of parsed) {
      if (typeof item === "string") {
        const name = item.trim();
        if (name) result.push({ id: name, name, isFromApi: false });
      } else if (item && typeof item === "object") {
        const name = getEntityName(item);
        const id = getEntityId(item) || name;
        if (name) {
          result.push({
            id,
            name,
            isFromApi: Boolean(item.isFromApi),
          });
        }
      }
    }
    return result;
  } catch {
    return [];
  }
}

function saveAdminCategoriesToStorage(list: CategoryOption[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      ADMIN_CATEGORIES_STORAGE_KEY,
      JSON.stringify(
        list.map((c) => ({
          id: c.id,
          name: c.name,
          isFromApi: Boolean(c.isFromApi),
        }))
      )
    );
  } catch {
    // ignore storage error
  }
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
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [year, setYear] = useState<number>(2026);

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>(
    DEFAULT_WAFIRAN_CATEGORIES[0]?.name || ""
  );
  const [color, setColor] = useState("");
  const [selectedSizes, setSelectedSizes] = useState<string[]>([
    "M",
    "L",
    "XL",
  ]);
  const [images, setImages] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  function loadDeletedIdsFromStorage(): string[] {
    try {
      const raw = localStorage.getItem(DELETED_PRODUCTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((x) => String(x)).filter(Boolean);
        }
      }
    } catch {
      // ignore storage error
    }
    return [];
  }

  function saveDeletedIdsToStorage(ids: string[]) {
    try {
      localStorage.setItem(
        DELETED_PRODUCTS_STORAGE_KEY,
        JSON.stringify(Array.from(new Set(ids)))
      );
    } catch {
      // ignore storage error
    }
  }

  async function loadCatalogAndSales() {
    setLoading(true);
    const localDeleted = loadDeletedIdsFromStorage();
    setDeletedIds(localDeleted);

    try {
      const token = getToken();
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      const [prodRes, catRes, ordRes] = await Promise.allSettled([
        api.getProducts(),
        api.getCategories(),
        typeof apiAny.getOrders === "function"
          ? apiAny.getOrders(token)
          : fetch(`${baseUrl}/orders`, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            }).then((r) => r.json()),
      ]);

      const categoryMap = new Map<string, CategoryOption>();

      // ১. আগে API থেকে আসা আসল ক্যাটাগরিগুলো লোড করুন (যাতে আসল DB ID থাকে)
      if (catRes.status === "fulfilled") {
        const rawCats =
          (catRes.value as any)?.data?.categories ||
          (catRes.value as any)?.data?.data ||
          (catRes.value as any)?.categories ||
          (Array.isArray((catRes.value as any)?.data)
            ? (catRes.value as any).data
            : []);
        const apiCatList = Array.isArray(rawCats) ? rawCats : [];

        for (const cat of apiCatList) {
          const name = getEntityName(cat);
          const id = getEntityId(cat);
          if (name) {
            categoryMap.set(name.toLowerCase(), {
              id: id || name,
              name,
              isFromApi: Boolean(id),
            });
          }
        }
      }

      // ২. স্টোরেজে থাকা ক্যাটাগরিগুলো যুক্ত করুন (যদি API তে না থাকে)
      const storedCats = readAdminCategoriesFromStorage();
      for (const sCat of storedCats) {
        const key = sCat.name.toLowerCase();
        const existing = categoryMap.get(key);
        if (!existing) {
          categoryMap.set(key, sCat);
        } else if (!existing.isFromApi && sCat.isFromApi && sCat.id) {
          categoryMap.set(key, sCat);
        }
      }

      // ৩. ডিফল্ট ক্যাটাগরিগুলো ফলব্যাক হিসেবে যুক্ত করুন (যদি আগে থেকে না থাকে)
      for (const defCat of DEFAULT_WAFIRAN_CATEGORIES) {
        const key = defCat.name.toLowerCase();
        if (!categoryMap.has(key)) {
          categoryMap.set(key, {
            id: defCat.id || defCat.name,
            name: defCat.name,
            isFromApi: false,
          });
        }
      }

      const mergedList = Array.from(categoryMap.values());
      setCategories(mergedList);
      saveAdminCategoriesToStorage(mergedList);

      if (mergedList.length > 0 && !selectedCategoryName) {
        setSelectedCategoryName(mergedList[0].name);
      }

      // প্রোডাক্ট লিস্ট লোড ও লোকাল ক্যাটাগরি ম্যাপ সিঙ্ক
      if (prodRes.status === "fulfilled") {
        const prods =
          (prodRes.value as any)?.data?.products ||
          (prodRes.value as any)?.data?.data ||
          (prodRes.value as any)?.products ||
          (Array.isArray((prodRes.value as any)?.data)
            ? (prodRes.value as any).data
            : []);
        const list = Array.isArray(prods) ? prods : [];
        const visibleList = list.filter((p: any) => {
          const pid = getEntityId(p);
          return !pid || !localDeleted.includes(pid);
        });
        setProducts(visibleList);

        const catEntries: Array<{
          id?: string;
          name?: string;
          categoryName: string;
        }> = [];
        for (const p of visibleList) {
          const catName =
            typeof p?.category === "string"
              ? p.category
              : p?.category?.name || p?.categoryName || "";
          if (catName.trim()) {
            catEntries.push({
              id: getEntityId(p),
              name: getProductName(p),
              categoryName: catName.trim(),
            });
          }
        }
        if (catEntries.length > 0) {
          saveLocalCategoryMap(catEntries);
        }
      }

      if (ordRes.status === "fulfilled") {
        const ords =
          (ordRes.value as any)?.data?.orders ||
          (ordRes.value as any)?.data?.data ||
          (ordRes.value as any)?.orders ||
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
    setYear(new Date().getFullYear());
    loadCatalogAndSales();
  }, []);

  async function handleDeleteProduct(prod: any) {
    const pid = getEntityId(prod);
    const pname = getProductName(prod);
    if (!pid) return;

    const confirmed = window.confirm(
      `"${pname}" প্রোডাক্টটি কি সত্যিই মুছে ফেলতে চান? ডিলিট করলে মেইন পেজে আর দেখাবে না।`
    );
    if (!confirmed) return;

    setDeletingId(pid);
    setMsg(null);

    try {
      const token = getToken();
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      if (typeof apiAny.deleteProduct === "function") {
        await apiAny.deleteProduct(pid, token);
      } else {
        await fetch(`${baseUrl}/products/${encodeURIComponent(pid)}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }).catch(() => null);
      }

      const nextDeleted = Array.from(new Set([...deletedIds, pid]));
      setDeletedIds(nextDeleted);
      saveDeletedIdsToStorage(nextDeleted);
      setProducts((prev) => prev.filter((item) => getEntityId(item) !== pid));
      setMsg({
        type: "ok",
        text: `"${pname}" প্রোডাক্টটি মুছে ফেলা হয়েছে।`,
      });
    } catch (err: any) {
      const nextDeleted = Array.from(new Set([...deletedIds, pid]));
      setDeletedIds(nextDeleted);
      saveDeletedIdsToStorage(nextDeleted);
      setProducts((prev) => prev.filter((item) => getEntityId(item) !== pid));
      setMsg({
        type: "ok",
        text: `"${pname}" প্রোডাক্টটি লিস্ট থেকে মুছে ফেলা হয়েছে।`,
      });
      console.warn("Delete fallback applied:", err);
    } finally {
      setDeletingId(null);
    }
  }

  function toggleSize(size: string) {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  }

  async function handleImagesPick(e: React.ChangeEvent<HTMLInputElement>) {
    setMsg(null);
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const maxBytes = 1.5 * 1024 * 1024;
    const validFiles: File[] = [];

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setMsg({ type: "err", text: "শুধুমাত্র ছবি সিলেক্ট করুন।" });
        return;
      }
      if (file.size > maxBytes) {
        setMsg({
          type: "err",
          text: "প্রতিটি ছবির সাইজ ১.৫ MB-এর কম রাখুন।",
        });
        return;
      }
      validFiles.push(file);
    }

    try {
      const dataUrls = await Promise.all(validFiles.map(readFileAsDataUrl));
      setImages((prev) => [...prev, ...dataUrls]);
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "ছবি সিলেক্ট করতে সমস্যা হয়েছে।",
      });
    } finally {
      e.target.value = "";
    }
  }

  function removeImageAt(index: number) {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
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
          item?.productId ??
            item?.product?.id ??
            item?.product?._id ??
            item?.id ??
            ""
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
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      const numPrice = Number(price);
      const numStock = Number(stock || 0);
      const trimmedTitle = title.trim();

      if (!trimmedTitle || Number.isNaN(numPrice) || numPrice <= 0) {
        throw new Error("সঠিক প্রোডাক্টের নাম এবং মূল্য দিন।");
      }

      let matchedCat = categories.find(
        (c) =>
          c.name.toLowerCase() === selectedCategoryName.trim().toLowerCase()
      );
      const finalCategoryName =
        matchedCat?.name || selectedCategoryName.trim() || "T-shirt";

      // যদি ক্যাটাগরি ডাটাবেজে না থাকে (isFromApi না হয়), তাহলে আগে ক্যাটাগরি তৈরি করে আসল ID নিন
      if (!matchedCat?.isFromApi) {
        try {
          const catCreateRes = await fetch(`${baseUrl}/categories`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ name: finalCategoryName }),
          });
          const catData = await catCreateRes.json().catch(() => null);
          const createdCatObj =
            catData?.data?.category || catData?.data || catData?.category;
          const createdId = getEntityId(createdCatObj);
          const createdName = getEntityName(createdCatObj) || finalCategoryName;

          if (createdId) {
            matchedCat = {
              id: createdId,
              name: createdName,
              isFromApi: true,
            };
          }
        } catch {
          // ignore if category already exists
        }
      }

      const payload: Record<string, any> = {
        title: trimmedTitle,
        name: trimmedTitle,
        price: numPrice,
        stock: Number.isNaN(numStock) ? 0 : numStock,
        description: description.trim(),
        sizes: selectedSizes,
        category: finalCategoryName,
        categoryName: finalCategoryName,
      };

      if (matchedCat?.id && matchedCat.isFromApi) {
        payload.categoryId = matchedCat.id;
      }

      if (color.trim()) {
        payload.color = color.trim();
        payload.colors = [color.trim()];
      }

      if (images.length > 0) {
        payload.image = images[0];
        payload.images = images;
      }

      let createdResponseData: any = null;

      if (typeof apiAny.createProduct === "function") {
        createdResponseData = await apiAny.createProduct(payload, token);
      } else {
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
        createdResponseData = data;
      }

      const createdProd =
        createdResponseData?.data?.product ||
        createdResponseData?.data ||
        createdResponseData?.product;

      saveLocalCategoryMap([
        {
          id: getEntityId(createdProd),
          name: trimmedTitle,
          categoryName: finalCategoryName,
        },
      ]);

      setTitle("");
      setPrice("");
      setStock("10");
      setColor("");
      setSelectedSizes(["M", "L", "XL"]);
      setImages([]);
      setDescription("");
      setMsg({
        type: "ok",
        text: `নতুন প্রোডাক্ট "${finalCategoryName}" ক্যাটাগরিতে সফলভাবে যুক্ত হয়েছে।`,
      });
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
      subtitle="নতুন প্রোডাক্ট যোগ করুন, ক্যাটাগরি নির্বাচন করুন ও বিক্রি দেখুন"
    >
      <div className="space-y-6">
        {/* Brand Banner */}
        <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-4 sm:p-6 text-white shadow-lg hover:shadow-xl transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="WafiRan"
              className="h-11 w-11 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/45 shadow-xs shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                ✦ WafiRan Catalog & Inventory
              </p>
              <h1 className="mt-0.5 text-lg sm:text-2xl font-black tracking-tight">
                প্রোডাক্ট ম্যানেজমেন্ট ও ক্যাটাগরি
              </h1>
              <p className="text-xs text-emerald-100/85">
                ক্যাটাগরি সিলেক্ট করে প্রোডাক্ট যোগ করলে মেইন পেজের ক্যাটাগরিতে সহজেই পাওয়া যাবে।
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 hover:shadow-md transition whitespace-nowrap self-start sm:self-auto"
          >
            স্টোর ফ্রন্ট দেখুন →
          </Link>
        </div>

        {msg && (
          <div
            className={`rounded-xl border p-3 text-xs font-bold shadow-2xs flex items-center justify-between gap-2 ${
              msg.type === "ok"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <span>{msg.text}</span>
            <button
              type="button"
              onClick={() => setMsg(null)}
              className="font-black cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Top Mini Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-br from-emerald-950 to-emerald-900 p-4 text-white shadow-md hover:shadow-xl transition">
            <p className="text-xs font-bold text-amber-300">মোট প্রোডাক্ট</p>
            <p className="mt-1 text-2xl font-black text-white">
              {products.length}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 shadow-md hover:shadow-xl hover:border-amber-400/70 transition">
            <p className="text-xs font-semibold text-slate-500">
              মোট বিক্রি হওয়া ইউনিট
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-800">
              {totalSoldUnits} টি
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Add Product Form */}
          <form
            onSubmit={handleCreateProduct}
            className="lg:col-span-5 rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:shadow-xl hover:border-amber-400/70 transition space-y-3.5"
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
                placeholder="যেমন: প্রিমিয়াম টি-শার্ট"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ক্যাটাগরি নির্বাচন করুন *
                </label>
                <select
                  value={selectedCategoryName}
                  onChange={(e) => setSelectedCategoryName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-950 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  কালার (যেমন: কালো, নেভি, অলিভ)
                </label>
                <input
                  type="text"
                  placeholder="যেমন: কালো / Black"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
                />
              </div>
            </div>

            {/* Sizes */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                সাইজ সিলেক্ট করুন
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_SIZES.map((sz) => {
                  const active = selectedSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => toggleSize(sz)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                        active
                          ? "border-amber-400 bg-emerald-950 text-amber-300 shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Click to open gallery (Multiple images) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ছবি সিলেক্ট করুন (একাধিক ছবি দেওয়া যাবে)
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-950/25 bg-emerald-950/[0.02] p-4 text-center hover:border-amber-400 hover:bg-amber-50/40 transition">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-emerald-950">
                    ক্লিক করে গ্যালারি থেকে এক বা একাধিক ছবি নিন
                  </p>
                  <p className="text-[11px] text-slate-500">
                    JPG, PNG, WebP (প্রতিটি সর্বোচ্চ ১.৫ MB)
                  </p>
                </div>

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagesPick}
                  className="hidden"
                />
              </label>

              {images.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {images.map((imgData, idx) => (
                    <div key={idx} className="relative h-20 w-20">
                      <img
                        src={imgData}
                        alt={`Preview ${idx + 1}`}
                        className="h-20 w-20 rounded-lg object-cover object-top border border-emerald-950/15"
                      />
                      <button
                        type="button"
                        onClick={() => removeImageAt(idx)}
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[11px] font-bold text-white shadow-xs cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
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
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 py-2.5 text-sm font-black text-emerald-950 shadow-xs hover:brightness-105 hover:shadow-md disabled:bg-slate-300 transition cursor-pointer"
            >
              {submitting ? "সেভ হচ্ছে..." : "প্রোডাক্ট যুক্ত করুন"}
            </button>
          </form>

          {/* Product List + Sold Count + Delete */}
          <div className="lg:col-span-7 rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:shadow-xl hover:border-amber-400/70 transition space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-emerald-950">
                প্রোডাক্ট তালিকা ও বিক্রি ({products.length})
              </h2>
              <button
                type="button"
                onClick={loadCatalogAndSales}
                className="rounded-lg border border-emerald-950/15 px-3 py-1.5 text-xs font-bold text-emerald-950 hover:border-amber-400 hover:bg-amber-50 transition cursor-pointer"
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
              <div className="divide-y divide-slate-100">
                {products.map((prod, idx) => {
                  const pid = getEntityId(prod);
                  const sold = getSoldCount(prod);
                  const prodSizes = Array.isArray(prod?.sizes)
                    ? prod.sizes.join(", ")
                    : "";
                  const prodColor =
                    prod?.color ||
                    (Array.isArray(prod?.colors)
                      ? prod.colors.join(", ")
                      : "");
                  const prodCat =
                    typeof prod?.category === "string"
                      ? prod.category
                      : prod?.category?.name || prod?.categoryName || "";
                  const thumbSrc =
                    Array.isArray(prod?.images) && prod.images.length > 0
                      ? prod.images[0]
                      : prod?.image || "";
                  const isDeletingThis = deletingId === pid;

                  return (
                    <div
                      key={pid || idx}
                      className="flex flex-col gap-2.5 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {thumbSrc && (
                          <img
                            src={thumbSrc}
                            alt={getProductName(prod)}
                            className="h-12 w-12 rounded-xl object-cover object-top border border-emerald-950/15 shrink-0"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display =
                                "none";
                            }}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-slate-800 truncate">
                              {getProductName(prod)}
                            </p>
                            {prodCat && (
                              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                                {prodCat}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            স্টক: {prod.stock ?? 0} • বিক্রি হয়েছে:{" "}
                            <span className="font-bold text-emerald-800">
                              {sold} টি
                            </span>
                            {prodColor ? ` • কালার: ${prodColor}` : ""}
                            {prodSizes ? ` • সাইজ: ${prodSizes}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span className="font-extrabold text-emerald-900">
                          ৳{prod.price}
                        </span>
                        <button
                          type="button"
                          disabled={isDeletingThis}
                          onClick={() => handleDeleteProduct(prod)}
                          className="rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-extrabold text-red-700 hover:bg-red-600 hover:text-white hover:border-red-600 disabled:opacity-50 transition cursor-pointer"
                        >
                          {isDeletingThis ? "মুছছে..." : "মুছুন"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="rounded-2xl border-t-2 border-amber-400/50 bg-gradient-to-r from-emerald-950 via-emerald-950 to-slate-950 py-4 px-4 sm:px-6 text-[11px] text-emerald-200/80 shadow-md flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © {year} WafiRan Admin. All rights reserved.{" "}
            <i>
              <b>Made By Alfa-Z</b>
            </i>
          </span>
          <Link
            href="/admin"
            className="text-amber-300 hover:underline font-bold"
          >
            ← ড্যাশবোর্ডে ফিরুন
          </Link>
        </footer>
      </div>
    </AdminShell>
  );
}