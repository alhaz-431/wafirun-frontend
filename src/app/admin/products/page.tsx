"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

const AVAILABLE_SIZES = ["S", "M", "L", "XL", "XXL"];
const PRODUCT_CATEGORY_MAP_KEY = "wafiran_product_category_map_v1";
const CATEGORIES_CACHE_KEY = "wafiran_categories_cache_v1";
const CATEGORIES_CHANNEL_NAME = "wafiran_categories_sync";
export const DELETED_PRODUCTS_STORAGE_KEY = "wafiran_deleted_product_ids_v1";

interface CategoryOption {
  id: string;
  name: string;
  slug?: string;
  isFromApi?: boolean;
}

interface ProductVariantImage {
  label: string;
  image: string;
}

function getEntityId(item: any): string {
  return String(item?.id ?? item?._id ?? "").trim();
}

function getEntityName(item: any): string {
  return String(item?.name ?? item?.title ?? "").trim();
}

function toSlug(value: string): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/_/g, "-");
}

function getProductName(item: any): string {
  return String(item?.title ?? item?.name ?? "Unnamed Product").trim();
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
      if (entry.id) current[`id:${String(entry.id).trim()}`] = cat;
      if (entry.name) {
        current[`name:${String(entry.name).trim().toLowerCase()}`] = cat;
      }
    }
    localStorage.setItem(PRODUCT_CATEGORY_MAP_KEY, JSON.stringify(current));
  } catch {
    // ignore storage error
  }
}

function resolveCategoryName(
  product: any,
  localMap?: Record<string, string>
): string {
  if (typeof product?.category === "string" && product.category.trim()) {
    return product.category.trim();
  }
  const nested =
    product?.category?.name ||
    product?.category?.title ||
    product?.categoryName ||
    product?.categoryTitle;
  if (nested && String(nested).trim()) {
    return String(nested).trim();
  }

  const map = localMap || readLocalCategoryMap();
  const pid = getEntityId(product);
  const pname = getProductName(product).toLowerCase();
  return (
    (pid && map[`id:${pid}`]) ||
    (pname && map[`name:${pname}`]) ||
    "Uncategorized"
  );
}

function resolveProductImage(product: any): string {
  if (
    Array.isArray(product?.images) &&
    product.images.length > 0 &&
    product.images[0]
  ) {
    return product.images[0];
  }
  if (
    Array.isArray(product?.variants) &&
    product.variants.length > 0 &&
    product.variants[0]?.image
  ) {
    return product.variants[0].image;
  }
  return product?.image || "/logo.png";
}

function writeCachedCategories(cats: CategoryOption[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(cats));
  } catch {
    // ignore storage error
  }
}

function extractCategoriesFromResponse(raw: any): CategoryOption[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data?.categories)
    ? raw.data.categories
    : Array.isArray(raw?.data?.data)
    ? raw.data.data
    : Array.isArray(raw?.categories)
    ? raw.categories
    : Array.isArray(raw?.data)
    ? raw.data
    : [];

  if (!Array.isArray(list)) return [];

  const map = new Map<string, CategoryOption>();
  for (const item of list) {
    const name = getEntityName(item);
    const slug = toSlug(item?.slug || name);
    const key = slug || name.toLowerCase();
    if (!key) continue;
    map.set(key, {
      id: getEntityId(item) || key,
      name: name || slug,
      slug,
      isFromApi: true,
    });
  }
  return Array.from(map.values());
}

async function compressImageFile(
  file: File,
  maxDim = 850,
  quality = 0.75
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("ছবি লোড করতে সমস্যা হয়েছে।"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("ছবি পড়া যায়নি।"));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function buildAuthHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export default function AdminProductsPage() {
  const apiAny = api as any;

  const baseUrl = useMemo(
    () =>
      (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, ""),
    []
  );

  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [localCategoryMap, setLocalCategoryMap] = useState<Record<string, string>>(
    {}
  );
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [year, setYear] = useState<number>(2026);

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>("");
  const [color, setColor] = useState("");
  const [selectedSizes, setSelectedSizes] = useState<string[]>(["M", "L", "XL"]);
  const [images, setImages] = useState<string[]>([]);
  const [variantLabel, setVariantLabel] = useState("");
  const [variants, setVariants] = useState<ProductVariantImage[]>([]);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const syncCategoriesOnly = useCallback(async () => {
    try {
      const token = getToken();
      const res = await fetch(`${baseUrl}/categories`, {
        cache: "no-store",
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!res.ok) return;
      const json = await res.json().catch(() => null);
      const apiCats = extractCategoriesFromResponse(json);

      setCategories(apiCats);
      writeCachedCategories(apiCats);
      setSelectedCategoryName((prev) => {
        if (apiCats.length === 0) return "";
        const exists = apiCats.some(
          (c) =>
            c.name.toLowerCase() === prev.toLowerCase() ||
            c.slug === toSlug(prev)
        );
        return exists ? prev : apiCats[0].name;
      });
    } catch {
      // keep existing state on network error
    }
  }, [baseUrl]);

  const loadCatalogAndSales = useCallback(
    async (isBackground = false) => {
      if (!isBackground) setLoading(true);
      setLocalCategoryMap(readLocalCategoryMap());

      try {
        const token = getToken();
        const [prodRes, catRes, ordRes] = await Promise.allSettled([
          api.getProducts(),
          fetch(`${baseUrl}/categories`, {
            cache: "no-store",
            credentials: "include",
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }).then((r) => (r.ok ? r.json() : api.getCategories())),
          typeof apiAny.getOrders === "function"
            ? apiAny.getOrders(token)
            : fetch(`${baseUrl}/orders`, {
                cache: "no-store",
                credentials: "include",
                headers: token ? { Authorization: `Bearer ${token}` } : {},
              }).then((r) => r.json()),
        ]);

        if (catRes.status === "fulfilled") {
          const apiCats = extractCategoriesFromResponse(catRes.value);
          setCategories(apiCats);
          writeCachedCategories(apiCats);
          setSelectedCategoryName((prev) => {
            if (apiCats.length === 0) return "";
            const exists = apiCats.some(
              (c) =>
                c.name.toLowerCase() === prev.toLowerCase() ||
                c.slug === toSlug(prev)
            );
            return exists ? prev : apiCats[0].name;
          });
        }

        if (prodRes.status === "fulfilled") {
          const prods =
            (prodRes.value as any)?.data?.products ||
            (prodRes.value as any)?.data?.data ||
            (prodRes.value as any)?.products ||
            (Array.isArray((prodRes.value as any)?.data)
              ? (prodRes.value as any).data
              : []);
          const list = Array.isArray(prods) ? prods : [];
          setProducts(list);

          const mapNow = readLocalCategoryMap();
          const catEntries: Array<{
            id?: string;
            name?: string;
            categoryName: string;
          }> = [];
          for (const p of list) {
            const catName = resolveCategoryName(p, mapNow);
            if (catName && catName !== "Uncategorized") {
              catEntries.push({
                id: getEntityId(p),
                name: getProductName(p),
                categoryName: catName,
              });
            }
          }
          if (catEntries.length > 0) {
            saveLocalCategoryMap(catEntries);
            setLocalCategoryMap(readLocalCategoryMap());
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
        if (!isBackground) setLoading(false);
      }
    },
    [apiAny, baseUrl]
  );

  useEffect(() => {
    setYear(new Date().getFullYear());
    loadCatalogAndSales(false);

    const handleCategorySync = () => syncCategoriesOnly();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") syncCategoriesOnly();
    };

    window.addEventListener("wafiran:categories-updated", handleCategorySync);
    document.addEventListener("visibilitychange", handleVisibility);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(CATEGORIES_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event?.data === "updated") handleCategorySync();
      };
    }

    return () => {
      window.removeEventListener("wafiran:categories-updated", handleCategorySync);
      document.removeEventListener("visibilitychange", handleVisibility);
      bc?.close();
    };
  }, [loadCatalogAndSales, syncCategoriesOnly]);

  function resetForm() {
    setEditingProductId(null);
    setTitle("");
    setPrice("");
    setStock("10");
    setColor("");
    setSelectedSizes(["M", "L", "XL"]);
    setImages([]);
    setVariants([]);
    setVariantLabel("");
    setDescription("");
    if (categories.length > 0) {
      setSelectedCategoryName(categories[0].name);
    }
  }

  function handleStartEdit(prod: any) {
    const pid = getEntityId(prod);
    setEditingProductId(pid || null);
    setTitle(getProductName(prod));
    setPrice(String(prod?.price ?? ""));
    setStock(String(prod?.stock ?? 0));

    const currentCat = resolveCategoryName(prod, localCategoryMap);
    if (currentCat && currentCat !== "Uncategorized") {
      const matched = categories.find(
        (c) =>
          c.name.toLowerCase() === currentCat.toLowerCase() ||
          c.slug === toSlug(currentCat)
      );
      setSelectedCategoryName(matched ? matched.name : categories[0]?.name || "");
    } else if (categories.length > 0) {
      setSelectedCategoryName(categories[0].name);
    }

    const firstColor =
      typeof prod?.color === "string"
        ? prod.color
        : Array.isArray(prod?.colors)
        ? prod.colors[0] || ""
        : "";
    setColor(firstColor);

    const sizes = Array.isArray(prod?.sizes) && prod.sizes.length > 0
      ? prod.sizes.map((s: any) => String(s))
      : ["M", "L", "XL"];
    setSelectedSizes(sizes);

    const imgs = Array.isArray(prod?.images) && prod.images.length > 0
      ? prod.images.filter(Boolean)
      : prod?.image
      ? [prod.image]
      : [];
    setImages(imgs);

    const vars = Array.isArray(prod?.variants)
      ? prod.variants.filter((v: any) => v && v.image)
      : [];
    setVariants(vars);
    setDescription(String(prod?.description ?? ""));
    setMsg({
      type: "ok",
      text: `"${getProductName(prod)}" এডিট মোডে লোড হয়েছে — ক্যাটাগরি/ছবি বদলে আপডেট করুন।`,
    });
    window.scrollTo({ top: 180, behavior: "smooth" });
  }

  async function handleDeleteProduct(prod: any) {
    const pid = getEntityId(prod);
    const pname = getProductName(prod);
    if (!pid) return;

    const confirmed = window.confirm(
      `"${pname}" প্রোডাক্টটি কি সত্যিই মুছে ফেলতে চান?`
    );
    if (!confirmed) return;

    setDeletingId(pid);
    setMsg(null);

    try {
      const token = getToken();
      const res = await fetch(`${baseUrl}/products/${encodeURIComponent(pid)}`, {
        method: "DELETE",
        credentials: "include",
        headers: buildAuthHeaders(token),
      });

      if (!res.ok && res.status !== 404) {
        const data = await res.json().catch(() => null);
        throw new Error(
          res.status === 401 || res.status === 403
            ? "অ্যাডমিন সেশন মেয়াদোত্তীর্ণ বা অনুমতি নেই। আবার লগইন করুন।"
            : data?.message || "প্রোডাক্ট ডিলিট করা যায়নি।"
        );
      }

      setProducts((prev) => prev.filter((item) => getEntityId(item) !== pid));
      if (editingProductId === pid) resetForm();
      setMsg({ type: "ok", text: `"${pname}" প্রোডাক্টটি মুছে ফেলা হয়েছে।` });
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "ডিলিট করতে সমস্যা হয়েছে।",
      });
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

    try {
      const compressed: string[] = [];
      for (const file of files) {
        if (!file.type.startsWith("image/")) {
          setMsg({ type: "err", text: "শুধুমাত্র ছবি সিলেক্ট করুন।" });
          return;
        }
        compressed.push(await compressImageFile(file));
      }
      setImages((prev) => Array.from(new Set([...prev, ...compressed])));
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "ছবি সিলেক্ট করতে সমস্যা হয়েছে।",
      });
    } finally {
      e.target.value = "";
    }
  }

  async function handleVariantImagePick(e: React.ChangeEvent<HTMLInputElement>) {
    setMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMsg({ type: "err", text: "শুধুমাত্র ছবি সিলেক্ট করুন।" });
      e.target.value = "";
      return;
    }

    try {
      const dataUrl = await compressImageFile(file);
      const label = variantLabel.trim() || `View ${variants.length + 1}`;
      setVariants((prev) => [...prev, { label, image: dataUrl }]);
      setImages((prev) => (prev.includes(dataUrl) ? prev : [...prev, dataUrl]));
      setVariantLabel("");
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "ভ্যারিয়েন্ট ছবি যোগ করতে সমস্যা হয়েছে।",
      });
    } finally {
      e.target.value = "";
    }
  }

  function removeImageAt(index: number) {
    setImages((prev) => {
      const target = prev[index];
      const next = prev.filter((_, idx) => idx !== index);
      if (target) {
        setVariants((vPrev) => vPrev.filter((v) => v.image !== target));
      }
      return next;
    });
  }

  function removeVariantAt(index: number) {
    setVariants((prev) => prev.filter((_, idx) => idx !== index));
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
        if (pid) map.set(`id:${pid}`, (map.get(`id:${pid}`) || 0) + qty);
        if (pname) map.set(`name:${pname}`, (map.get(`name:${pname}`) || 0) + qty);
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

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setSubmitting(true);

    try {
      const token = getToken();
      const numPrice = Number(price);
      const numStock = Number(stock || 0);
      const trimmedTitle = title.trim();

      if (!trimmedTitle || Number.isNaN(numPrice) || numPrice <= 0) {
        throw new Error("সঠিক প্রোডাক্টের নাম এবং মূল্য দিন।");
      }

      const matchedCat = categories.find(
        (c) =>
          c.name.toLowerCase() === selectedCategoryName.trim().toLowerCase() ||
          c.slug === toSlug(selectedCategoryName)
      );

      if (!matchedCat) {
        throw new Error(
          "আগে ক্যাটাগরি ম্যানেজমেন্ট থেকে অন্তত একটি ক্যাটাগরি তৈরি করুন।"
        );
      }

      const uniqueImages = Array.from(
        new Set([...images, ...variants.map((v) => v.image).filter(Boolean)])
      );

      const payload: Record<string, any> = {
        title: trimmedTitle,
        name: trimmedTitle,
        price: numPrice,
        stock: Number.isNaN(numStock) ? 0 : numStock,
        description: description.trim(),
        sizes: selectedSizes,
        category: matchedCat.name,
        categoryName: matchedCat.name,
        categoryId: matchedCat.id,
      };

      if (color.trim()) {
        payload.color = color.trim();
        payload.colors = [color.trim()];
      }
      if (uniqueImages.length > 0) {
        payload.image = uniqueImages[0];
        payload.images = uniqueImages;
      }
      if (variants.length > 0) {
        payload.variants = variants;
      }

      let res: Response;
      if (editingProductId) {
        res = await fetch(
          `${baseUrl}/products/${encodeURIComponent(editingProductId)}`,
          {
            method: "PATCH",
            credentials: "include",
            headers: buildAuthHeaders(token),
            body: JSON.stringify(payload),
          }
        );
        if (res.status === 405) {
          res = await fetch(
            `${baseUrl}/products/${encodeURIComponent(editingProductId)}`,
            {
              method: "PUT",
              credentials: "include",
              headers: buildAuthHeaders(token),
              body: JSON.stringify(payload),
            }
          );
        }
      } else {
        res = await fetch(`${baseUrl}/products`, {
          method: "POST",
          credentials: "include",
          headers: buildAuthHeaders(token),
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error(
            "এই ডিভাইসে অ্যাডমিন অনুমতি নেই বা লগইন সেশন শেষ হয়ে গেছে। আবার লগইন করুন।"
          );
        }
        if (res.status === 413) {
          throw new Error("ছবির সাইজ বেশি হয়ে গেছে, কম ছবি বা ছোট ছবি দিন।");
        }
        throw new Error(
          data?.message || `প্রোডাক্ট সেভ করা যায়নি (${res.status})।`
        );
      }

      const savedProd = data?.data?.product || data?.data || data?.product;
      saveLocalCategoryMap([
        {
          id: editingProductId || getEntityId(savedProd),
          name: trimmedTitle,
          categoryName: matchedCat.name,
        },
      ]);
      setLocalCategoryMap(readLocalCategoryMap());

      const wasEditing = Boolean(editingProductId);
      resetForm();
      setMsg({
        type: "ok",
        text: wasEditing
          ? `"${trimmedTitle}" আপডেট হয়েছে এবং "${matchedCat.name}" ক্যাটাগরিতে সেট করা হয়েছে।`
          : `নতুন প্রোডাক্ট "${matchedCat.name}" ক্যাটাগরিতে যুক্ত হয়েছে।`,
      });
      await loadCatalogAndSales(true);
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "প্রোডাক্ট সেভ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const totalSoldUnits = useMemo(
    () => products.reduce((sum, p) => sum + getSoldCount(p), 0),
    [products, soldCountMap]
  );

  return (
    <AdminShell
      title="প্রোডাক্ট ও বিক্রির হিসাব"
      subtitle="নতুন প্রোডাক্ট যোগ করুন, এডিট করে ক্যাটাগরি/ছবি বদলান ও বিক্রি দেখুন"
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-4 sm:p-6 text-white shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="WafiRan"
              className="h-11 w-11 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/45 shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                ✦ WafiRan Catalog & Inventory ({year})
              </p>
              <h1 className="mt-0.5 text-lg sm:text-2xl font-black tracking-tight">
                প্রোডাক্ট ম্যানেজমেন্ট ও ক্যাটাগরি
              </h1>
              <p className="text-xs text-emerald-100/85">
                অ্যাডমিন ক্যাটাগরি অনুযায়ী প্রোডাক্ট যোগ, এডিট ও ম্যানেজ করুন।
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition whitespace-nowrap self-start sm:self-auto"
          >
            স্টোর ফ্রন্ট দেখুন →
          </Link>
        </div>

        {msg && (
          <div
            className={`rounded-xl border p-3 text-xs font-bold flex items-center justify-between gap-2 ${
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-br from-emerald-950 to-emerald-900 p-4 text-white shadow-md">
            <p className="text-xs font-bold text-amber-300">মোট প্রোডাক্ট</p>
            <p className="mt-1 text-2xl font-black">{products.length}</p>
          </div>
          <div className="rounded-2xl border border-emerald-950/15 bg-white p-4 shadow-md">
            <p className="text-xs font-semibold text-slate-500">
              মোট বিক্রি হওয়া ইউনিট
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-800">
              {totalSoldUnits} টি
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-6 rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-emerald-950">
                {editingProductId
                  ? "প্রোডাক্ট এডিট করুন"
                  : "নতুন প্রোডাক্ট যুক্ত করুন"}
              </h2>
              <div className="flex items-center gap-2">
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    বাতিল
                  </button>
                )}
                <button
                  type="button"
                  onClick={syncCategoriesOnly}
                  className="rounded-lg border border-emerald-950/15 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-950 hover:bg-amber-300 transition cursor-pointer"
                >
                  ↻ ক্যাটাগরি সিঙ্ক
                </button>
              </div>
            </div>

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
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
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
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ক্যাটাগরি নির্বাচন করুন *
                </label>
                <select
                  required
                  value={selectedCategoryName}
                  onChange={(e) => setSelectedCategoryName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-950"
                >
                  {categories.length === 0 ? (
                    <option value="">আগে ক্যাটাগরি তৈরি করুন</option>
                  ) : (
                    categories.map((cat) => (
                      <option
                        key={cat.slug || cat.id || cat.name}
                        value={cat.name}
                      >
                        {cat.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  কালার
                </label>
                <input
                  type="text"
                  placeholder="যেমন: কালো / Black"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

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
                      className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                        active
                          ? "border-amber-400 bg-emerald-950 text-amber-300"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Styled Gallery Picker Box for Product Images */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                প্রোডাক্ট ছবি (একাধিক সিলেক্ট করা যাবে)
              </label>
              <label className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-950/25 bg-emerald-50/40 px-4 py-4 text-center transition hover:border-amber-400 hover:bg-amber-50/40">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagesPick}
                  className="sr-only"
                />
                <span className="text-lg">🖼️</span>
                <span className="mt-1 text-xs font-extrabold text-emerald-950">
                  গ্যালারি থেকে ছবি নিতে এখানে ক্লিক করুন
                </span>
                <span className="text-[11px] text-slate-500">
                  {images.length > 0
                    ? `${images.length} টি ছবি সিলেক্ট করা আছে`
                    : "JPG, PNG, WEBP"}
                </span>
              </label>

              {images.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {images.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative h-16 w-16 rounded-xl overflow-hidden border border-slate-200"
                    >
                      <img
                        src={src}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImageAt(idx)}
                        className="absolute top-0.5 right-0.5 rounded bg-rose-600 text-white text-[10px] px-1 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Styled Variant Image Box */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                ভ্যারিয়েন্ট ছবি
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="যেমন: Navy / Back View"
                  value={variantLabel}
                  onChange={(e) => setVariantLabel(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-950/20 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-950 hover:border-amber-400 hover:bg-amber-50 transition shrink-0">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleVariantImagePick}
                    className="sr-only"
                  />
                  <span>+ ভ্যারিয়েন্ট ছবি</span>
                </label>
              </div>
              {variants.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {variants.map((v, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800"
                    >
                      {v.label}
                      <button
                        type="button"
                        onClick={() => removeVariantAt(idx)}
                        className="text-rose-600 font-bold cursor-pointer"
                      >
                        ✕
                      </button>
                    </span>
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
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || categories.length === 0}
              className="w-full rounded-xl bg-emerald-950 py-2.5 text-sm font-extrabold text-amber-300 hover:bg-emerald-900 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? "সেভ হচ্ছে..."
                : editingProductId
                ? "প্রোডাক্ট আপডেট করুন"
                : "প্রোডাক্ট যুক্ত করুন"}
            </button>
          </form>

          <div className="lg:col-span-6 rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-emerald-950">
                বিদ্যমান প্রোডাক্ট ({products.length})
              </h2>
              <Link
                href="/admin/categories"
                className="text-xs font-bold text-emerald-800 underline"
              >
                ক্যাটাগরি ম্যানেজ করুন →
              </Link>
            </div>

            {loading ? (
              <p className="text-xs text-slate-500">লোড হচ্ছে...</p>
            ) : products.length === 0 ? (
              <p className="text-xs text-slate-500">কোনো প্রোডাক্ট নেই।</p>
            ) : (
              <div className="space-y-2.5">
                {products.map((prod, i) => {
                  const pid = getEntityId(prod) || String(i);
                  const pname = getProductName(prod);
                  const pcat = resolveCategoryName(prod, localCategoryMap);
                  const pimg = resolveProductImage(prod);
                  const soldCount = getSoldCount(prod);
                  const variantsCount = Array.isArray(prod?.variants)
                    ? prod.variants.length
                    : 0;

                  return (
                    <div
                      key={pid}
                      className="flex items-center justify-between gap-3 rounded-xl border border-emerald-950/15 bg-white p-3 shadow-xs transition hover:border-amber-400/80"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={pimg}
                          alt={pname}
                          className="h-14 w-14 rounded-lg border border-slate-200 object-cover bg-slate-50 shrink-0"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              "/logo.png";
                          }}
                        />
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-extrabold text-emerald-950 truncate">
                            {pname}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                            <span className="rounded bg-emerald-50 px-2 py-0.5 font-bold text-emerald-900 border border-emerald-200/70">
                              {pcat}
                            </span>
                            <span className="font-bold text-emerald-950">
                              ৳{Number(prod?.price ?? 0).toLocaleString()}
                            </span>
                            <span>• স্টক: {Number(prod?.stock ?? 0)}</span>
                            <span>• বিক্রি: {soldCount} টি</span>
                            {variantsCount > 0 && (
                              <span className="text-amber-700 font-semibold">
                                • {variantsCount} ভ্যারিয়েন্ট
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(prod)}
                          className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-emerald-950 transition hover:bg-amber-300 cursor-pointer"
                        >
                          এডিট
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === pid || !getEntityId(prod)}
                          onClick={() => handleDeleteProduct(prod)}
                          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingId === pid ? "মুছছে..." : "ডিলিট"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}