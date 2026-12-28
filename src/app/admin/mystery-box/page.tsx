"use client";

import React, { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";

export interface MysteryBoxItem {
  id: string;
  title: string;
  price: number;
  regularPrice?: number;
  imageUrl: string;
  description?: string;
  productLink?: string;
  offerTag?: string;
  offerBadge?: string;
  offerNote?: string;
  isActive: boolean;
  createdAt: string;
}

export const STORAGE_KEY = "wafiran_mystery_box_items_v1";
export const SYNC_EVENT = "wafiran:mystery-box-updated";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

function isMysteryProduct(p: any): boolean {
  if (!p) return false;
  if (p.isMysteryBox === true || p.is_mystery_box === true) return true;

  const catObj = typeof p.category === "object" ? p.category : null;
  const fields = [
    typeof p.category === "string" ? p.category : "",
    catObj?.name || "",
    catObj?.slug || "",
    p.categoryName || "",
    p.badge || "",
    p.name || "",
    p.title || "",
  ]
    .join(" ")
    .toLowerCase();

  return (
    fields.includes("mystery") ||
    fields.includes("mistry") ||
    fields.includes("mystory") ||
    fields.includes("মিস্ট্রি")
  );
}

function extractProducts(raw: any): any[] {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data?.products)
    ? raw.data.products
    : Array.isArray(raw?.data?.data)
    ? raw.data.data
    : Array.isArray(raw?.products)
    ? raw.products
    : Array.isArray(raw?.data)
    ? raw.data
    : [];
  return Array.isArray(list) ? list : [];
}

function mapProductToMysteryItem(p: any, idx: number): MysteryBoxItem {
  const id = String(p?.id ?? p?._id ?? `mb_${idx}`).trim();
  const title = String(p?.name ?? p?.title ?? "Mystery Box").trim();
  const price = Number(p?.discountPrice ?? p?.price ?? 0);
  const rawRegular = Number(
    p?.regularPrice ?? p?.compareAtPrice ?? p?.price ?? 0
  );
  const regularPrice =
    !Number.isNaN(rawRegular) && rawRegular > price ? rawRegular : undefined;

  const imageUrl =
    Array.isArray(p?.images) && p.images.length > 0
      ? p.images[0]
      : p?.image || p?.imageUrl || "/logo.png";

  return {
    id,
    title,
    price: Number.isNaN(price) ? 0 : price,
    regularPrice,
    imageUrl,
    description: p?.description,
    productLink: id ? `/products/${encodeURIComponent(id)}` : "/#products",
    offerBadge: p?.offerBadge || p?.badge,
    isActive: p?.isActive !== false && p?.inStock !== false,
    createdAt: String(p?.createdAt || new Date().toISOString()),
  };
}

function readItems(): MysteryBoxItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveItems(items: MysteryBoxItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota error
  }
  window.dispatchEvent(new Event(SYNC_EVENT));
  try {
    const bc = new BroadcastChannel(SYNC_EVENT);
    bc.postMessage("updated");
    bc.close();
  } catch {
    // ignore
  }
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token =
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("adminToken") ||
    "";
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 800;
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => reject(new Error("Image load failed"));
      img.src = String(reader.result || "");
    };
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}

export default function AdminMysteryBoxPage() {
  const [items, setItems] = useState<MysteryBoxItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [regularPrice, setRegularPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageName, setImageName] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [message, setMessage] = useState("");

  const fetchMysteryItems = useCallback(async () => {
    const cached = readItems();
    if (cached.length > 0) setItems(cached);

    try {
      const res = await fetch(`${API_BASE}/products`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      const mapped = extractProducts(json)
        .filter(isMysteryProduct)
        .map(mapProductToMysteryItem);

      if (mapped.length > 0) {
        setItems(mapped);
        saveItems(mapped);
      }
    } catch {
      // keep local cache on network error
    }
  }, []);

  useEffect(() => {
    fetchMysteryItems();
  }, [fetchMysteryItems]);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setPrice("");
    setRegularPrice("");
    setImageUrl("");
    setImageName("");
    setIsActive(true);
  }

  async function handleGalleryPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setMessage("");
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
      setImageName(file.name);
    } catch {
      setMessage("ছবি লোড করা যায়নি।");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanPrice = Number(price);
    const cleanRegular = regularPrice ? Number(regularPrice) : undefined;

    if (!cleanTitle || !Number.isFinite(cleanPrice) || cleanPrice <= 0) {
      setMessage("সঠিক নাম ও মূল্য দিন।");
      return;
    }

    setSubmitting(true);
    setMessage("");

    const finalImage = imageUrl.trim() || "/logo.png";
    const apiPayload: Record<string, any> = {
      name: cleanTitle,
      title: cleanTitle,
      category: "Mystery Box",
      isMysteryBox: true,
      price:
        cleanRegular && cleanRegular > cleanPrice ? cleanRegular : cleanPrice,
      discountPrice:
        cleanRegular && cleanRegular > cleanPrice ? cleanPrice : undefined,
      regularPrice:
        cleanRegular && cleanRegular > cleanPrice ? cleanRegular : undefined,
      images: [finalImage],
      image: finalImage,
      isActive,
      inStock: isActive,
      badge: "Mystery Box",
    };

    try {
      const endpoint = editingId
        ? `${API_BASE}/products/${encodeURIComponent(editingId)}`
        : `${API_BASE}/products`;
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify(apiPayload),
      });

      if (res.ok) {
        await fetchMysteryItems();
        setMessage(
          editingId ? "সার্ভারে আপডেট হয়েছে।" : "সার্ভারে যুক্ত হয়েছে।"
        );
        resetForm();
        setTimeout(() => setMessage(""), 2500);
        return;
      }
    } catch {
      // fall back to local storage below
    } finally {
      setSubmitting(false);
    }

    const existing = editingId ? items.find((i) => i.id === editingId) : null;
    const localPayload: MysteryBoxItem = {
      id: editingId || `mb_${Date.now()}`,
      title: cleanTitle,
      price: cleanPrice,
      regularPrice:
        cleanRegular && cleanRegular > cleanPrice ? cleanRegular : undefined,
      imageUrl: finalImage,
      description: existing?.description,
      productLink: existing?.productLink,
      offerTag: existing?.offerTag,
      offerBadge: existing?.offerBadge,
      offerNote: existing?.offerNote,
      isActive,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };

    const next = editingId
      ? items.map((item) => (item.id === editingId ? localPayload : item))
      : [localPayload, ...items];

    setItems(next);
    saveItems(next);
    setMessage("সার্ভার সাড়া দেয়নি—লোকালি সেভ হয়েছে।");
    resetForm();
    setTimeout(() => setMessage(""), 2500);
  }

  function handleEdit(item: MysteryBoxItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setPrice(String(item.price));
    setRegularPrice(item.regularPrice ? String(item.regularPrice) : "");
    setImageUrl(item.imageUrl);
    setImageName("সংরক্ষিত ছবি");
    setIsActive(item.isActive);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    try {
      await fetch(`${API_BASE}/products/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { ...getAuthHeaders() },
      });
    } catch {
      // ignore
    }
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    saveItems(next);
    if (editingId === id) resetForm();
  }

  async function toggleActive(item: MysteryBoxItem) {
    const nextActive = !item.isActive;
    try {
      await fetch(`${API_BASE}/products/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ isActive: nextActive, inStock: nextActive }),
      });
    } catch {
      // ignore
    }
    const next = items.map((row) =>
      row.id === item.id ? { ...row, isActive: nextActive } : row
    );
    setItems(next);
    saveItems(next);
  }

  return (
    <AdminShell title="Mystery Box ম্যানেজমেন্ট">
      <div className="mx-auto max-w-5xl space-y-5">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-amber-300/70 bg-white p-4 sm:p-5 shadow-sm space-y-4"
        >
          <h2 className="text-sm sm:text-base font-extrabold text-emerald-950">
            {editingId ? "মিস্ট্রি বক্স এডিট" : "নতুন মিস্ট্রি বক্স"}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                নাম *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mystery Box 5 Combo"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ছবি
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-amber-400 bg-amber-50/40 p-2">
                <label className="shrink-0 cursor-pointer rounded-lg bg-emerald-950 px-3 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition">
                  {uploadingImage ? "লোড..." : "📷 গ্যালারি"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleGalleryPick}
                    className="hidden"
                  />
                </label>

                {imageUrl ? (
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <img
                      src={imageUrl}
                      alt="Preview"
                      className="h-9 w-9 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <span className="text-xs text-slate-700 truncate">
                      {imageName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl("");
                        setImageName("");
                      }}
                      className="ml-auto text-xs font-bold text-rose-600 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500 truncate">
                    ছবি সিলেক্ট করুন
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                মূল্য (৳) *
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="590"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                আগের মূল্য (৳)
              </label>
              <input
                type="number"
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value)}
                placeholder="1040"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-emerald-800"
            />
            হোমপেজে দেখাও
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-950 px-5 py-2 text-sm font-extrabold text-amber-300 hover:bg-emerald-900 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? "সংরক্ষণ হচ্ছে..."
                : editingId
                ? "আপডেট"
                : "যোগ করুন"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 cursor-pointer"
              >
                বাতিল
              </button>
            )}
            {message && (
              <span className="text-xs font-bold text-emerald-700">
                {message}
              </span>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col"
            >
              <div className="relative h-40 bg-amber-50/40">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover object-top"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/logo.png";
                  }}
                />
                <span
                  className={`absolute right-2 top-2 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    item.isActive
                      ? "bg-emerald-700 text-amber-200"
                      : "bg-slate-700 text-slate-200"
                  }`}
                >
                  {item.isActive ? "Active" : "Hidden"}
                </span>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-sm text-emerald-950 truncate">
                    {item.title}
                  </h3>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-base font-black text-emerald-950">
                      ৳{item.price.toLocaleString("en-IN")}
                    </span>
                    {item.regularPrice && item.regularPrice > item.price && (
                      <span className="text-xs text-slate-400 line-through">
                        ৳{item.regularPrice.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleActive(item)}
                    className="flex-1 rounded-lg border border-slate-300 py-1.5 font-bold text-slate-700 cursor-pointer"
                  >
                    {item.isActive ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="flex-1 rounded-lg bg-amber-400 py-1.5 font-extrabold text-emerald-950 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}