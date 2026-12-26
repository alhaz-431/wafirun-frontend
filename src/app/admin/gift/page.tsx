"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

export interface GiftItem {
  id: string;
  name: string;
  price: number;
  discountPrice?: number;
  stock: number;
  image: string;
  badge?: string;
  description?: string;
  showOnHome: boolean;
  createdAt: string;
}

export interface GiftSectionConfig {
  visibleOnHome: boolean;
  title: string;
  subtitle: string;
}

export const GIFTS_STORAGE_KEY = "wafiran_gifts_v1";
export const GIFT_SECTION_CONFIG_KEY = "wafiran_gift_section_config_v1";
export const GIFTS_CHANNEL_NAME = "wafiran_gifts_sync";

const DEFAULT_SECTION_CONFIG: GiftSectionConfig = {
  visibleOnHome: true,
  title: "WafiRan Gift Box & Special Hampers",
  subtitle: "প্রিয়জনের জন্য সাজানো স্পেশাল গিফট কালেকশন",
};

export function readGiftsFromStorage(): GiftItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GIFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function readGiftSectionConfig(): GiftSectionConfig {
  if (typeof window === "undefined") return DEFAULT_SECTION_CONFIG;
  try {
    const raw = localStorage.getItem(GIFT_SECTION_CONFIG_KEY);
    if (!raw) return DEFAULT_SECTION_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      visibleOnHome:
        typeof parsed?.visibleOnHome === "boolean"
          ? parsed.visibleOnHome
          : true,
      title:
        typeof parsed?.title === "string" && parsed.title.trim()
          ? parsed.title
          : DEFAULT_SECTION_CONFIG.title,
      subtitle:
        typeof parsed?.subtitle === "string" && parsed.subtitle.trim()
          ? parsed.subtitle
          : DEFAULT_SECTION_CONFIG.subtitle,
    };
  } catch {
    return DEFAULT_SECTION_CONFIG;
  }
}

function broadcastGiftsSync() {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event("wafiran-gifts-updated"));
  } catch {
    // ignore
  }
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel(GIFTS_CHANNEL_NAME);
      bc.postMessage("updated");
      bc.close();
    }
  } catch {
    // ignore
  }
}

function saveGifts(items: GiftItem[]): { ok: boolean; error?: string } {
  if (typeof window === "undefined") {
    return { ok: false, error: "Client unavailable" };
  }
  try {
    localStorage.setItem(GIFTS_STORAGE_KEY, JSON.stringify(items));
    broadcastGiftsSync();
    return { ok: true };
  } catch (err: any) {
    return {
      ok: false,
      error:
        err?.name === "QuotaExceededError"
          ? "ব্রাউজারের লোকাল স্টোরেজ ফুল হয়ে গেছে। ছোট সাইজের ছবি দিন বা পুরনো গিফট ডিলিট করুন।"
          : "গিফট সেভ করা যায়নি। আবার চেষ্টা করুন।",
    };
  }
}

function saveSectionConfig(config: GiftSectionConfig) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GIFT_SECTION_CONFIG_KEY, JSON.stringify(config));
    broadcastGiftsSync();
  } catch {
    // ignore
  }
}

async function compressGalleryImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Image read failed"));
    reader.readAsDataURL(file);
  });

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = dataUrl;
    });

    const maxSide = 640;
    let { width, height } = img;
    if (width > maxSide || height > maxSide) {
      if (width >= height) {
        height = Math.max(1, Math.round((height * maxSide) / width));
        width = maxSide;
      } else {
        width = Math.max(1, Math.round((width * maxSide) / height));
        height = maxSide;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;

    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.68);
  } catch {
    return dataUrl;
  }
}

export default function AdminGiftPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [sectionConfig, setSectionConfig] = useState<GiftSectionConfig>(
    DEFAULT_SECTION_CONFIG
  );
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [image, setImage] = useState("");
  const [imageFileName, setImageFileName] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [badge, setBadge] = useState("Gift Ready");
  const [description, setDescription] = useState("");
  const [showOnHome, setShowOnHome] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setGifts(readGiftsFromStorage());
    setSectionConfig(readGiftSectionConfig());
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setPrice("");
    setDiscountPrice("");
    setStock("10");
    setImage("");
    setImageFileName("");
    setBadge("Gift Ready");
    setDescription("");
    setShowOnHome(true);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleGalleryChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("err", "দয়া করে গ্যালারি থেকে একটি ছবি সিলেক্ট করুন।");
      return;
    }

    setUploadingImage(true);
    try {
      const compressed = await compressGalleryImage(file);
      setImage(compressed);
      setImageFileName(file.name);
      showToast("ok", "গ্যালারি থেকে ছবি যুক্ত হয়েছে।");
    } catch {
      showToast("err", "ছবি লোড করা যায়নি, অন্য একটি ছবি চেষ্টা করুন।");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleToggleSectionVisibility = () => {
    const nextConfig: GiftSectionConfig = {
      ...sectionConfig,
      visibleOnHome: !sectionConfig.visibleOnHome,
    };
    setSectionConfig(nextConfig);
    saveSectionConfig(nextConfig);
    showToast(
      "ok",
      nextConfig.visibleOnHome
        ? "মেইন পেজে Gift সেকশন Show করা হয়েছে।"
        : "মেইন পেজ থেকে Gift সেকশন Hide করা হয়েছে।"
    );
  };

  const handleSaveSectionMeta = (e: React.FormEvent) => {
    e.preventDefault();
    const nextConfig: GiftSectionConfig = {
      ...sectionConfig,
      title: sectionConfig.title.trim() || DEFAULT_SECTION_CONFIG.title,
      subtitle:
        sectionConfig.subtitle.trim() || DEFAULT_SECTION_CONFIG.subtitle,
    };
    setSectionConfig(nextConfig);
    saveSectionConfig(nextConfig);
    showToast("ok", "Gift সেকশনের হেডিং আপডেট হয়েছে।");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = name.trim();
    const numericPrice = Number(price);

    if (!cleanName || Number.isNaN(numericPrice) || numericPrice <= 0) {
      showToast("err", "গিফটের নাম এবং সঠিক মূল দাম (৳) দিতে হবে।");
      return;
    }

    const numericDiscount = discountPrice.trim()
      ? Number(discountPrice)
      : undefined;
    const numericStock = Math.max(0, Number(stock || 0));

    if (editingId) {
      const updated = gifts.map((g) =>
        g.id === editingId
          ? {
              ...g,
              name: cleanName,
              price: numericPrice,
              discountPrice:
                numericDiscount && numericDiscount > 0
                  ? numericDiscount
                  : undefined,
              stock: Number.isNaN(numericStock) ? 0 : numericStock,
              image: image || g.image || "/logo.png",
              badge: badge.trim() || "Gift Ready",
              description: description.trim(),
              showOnHome,
            }
          : g
      );

      const saved = saveGifts(updated);
      if (!saved.ok) {
        showToast("err", saved.error || "আপডেট করা যায়নি।");
        return;
      }

      setGifts(updated);
      showToast("ok", "✅ গিফট প্রোডাক্ট আপডেট হয়েছে!");
    } else {
      const newItem: GiftItem = {
        id: `gift-${Date.now()}`,
        name: cleanName,
        price: numericPrice,
        discountPrice:
          numericDiscount && numericDiscount > 0 ? numericDiscount : undefined,
        stock: Number.isNaN(numericStock) ? 0 : numericStock,
        image: image || "/logo.png",
        badge: badge.trim() || "Gift Ready",
        description: description.trim(),
        showOnHome,
        createdAt: new Date().toISOString(),
      };

      const updated = [newItem, ...gifts];
      const saved = saveGifts(updated);
      if (!saved.ok) {
        showToast("err", saved.error || "যোগ করা যায়নি।");
        return;
      }

      setGifts(updated);
      showToast("ok", "✅ নতুন গিফট প্রোডাক্ট যোগ হয়েছে!");
    }

    resetForm();
  };

  const handleEdit = (item: GiftItem) => {
    setEditingId(item.id);
    setName(item.name);
    setPrice(String(item.price));
    setDiscountPrice(item.discountPrice ? String(item.discountPrice) : "");
    setStock(String(item.stock));
    setImage(item.image === "/logo.png" ? "" : item.image);
    setImageFileName(
      item.image && item.image !== "/logo.png" ? "Saved photo" : ""
    );
    setBadge(item.badge || "Gift Ready");
    setDescription(item.description || "");
    setShowOnHome(item.showOnHome);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleHome = (id: string) => {
    const updated = gifts.map((g) =>
      g.id === id ? { ...g, showOnHome: !g.showOnHome } : g
    );
    const saved = saveGifts(updated);
    if (!saved.ok) {
      showToast("err", saved.error || "আপডেট করা যায়নি।");
      return;
    }
    setGifts(updated);
  };

  const handleDelete = (id: string) => {
    const updated = gifts.filter((g) => g.id !== id);
    const saved = saveGifts(updated);
    if (!saved.ok) {
      showToast("err", saved.error || "ডিলিট করা যায়নি।");
      return;
    }
    setGifts(updated);
    if (editingId === id) resetForm();
    showToast("ok", "গিফট প্রোডাক্ট ডিলিট করা হয়েছে।");
  };

  const handleClearAllGifts = () => {
    if (gifts.length === 0) return;
    const saved = saveGifts([]);
    if (!saved.ok) {
      showToast("err", saved.error || "ডিলিট করা যায়নি।");
      return;
    }
    setGifts([]);
    resetForm();
    showToast("ok", "সব গিফট প্রোডাক্ট ডিলিট করা হয়েছে।");
  };

  return (
    <AdminShell
      title="Gift Page & Products Manager"
      subtitle="গিফট প্রোডাক্ট Add/Delete করুন এবং মেইন পেজে পুরো Gift সেকশন Show বা Hide করুন।"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-950/15 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-4 sm:p-5 text-white shadow-md">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-amber-300">
              🎁 Gift Section Controls
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100 mt-0.5">
              মেইন পেজে পুরো Gift সেকশন Show/Hide ও প্রোডাক্ট ম্যানেজমেন্ট।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/#gift"
              className="rounded-xl border border-amber-300/60 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-amber-200 hover:bg-white/20 transition"
            >
              মেইন পেজ দেখুন →
            </Link>

            <span className="rounded-full border border-amber-400/50 bg-white/10 px-3 py-1.5 text-xs font-extrabold text-amber-200">
              মোট গিফট: {gifts.length}
            </span>

            <button
              type="button"
              onClick={handleToggleSectionVisibility}
              className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold border transition-all cursor-pointer ${
                sectionConfig.visibleOnHome
                  ? "border-amber-300 bg-amber-400 text-emerald-950 hover:bg-amber-300"
                  : "border-red-300 bg-red-600 text-white hover:bg-red-500"
              }`}
            >
              {sectionConfig.visibleOnHome
                ? "Main Page: SHOWN (Hide করো)"
                : "Main Page: HIDDEN (Show করো)"}
            </button>
          </div>
        </div>

        {toast && (
          <div
            role="status"
            className={`mb-4 rounded-xl border px-4 py-3 text-xs sm:text-sm font-bold shadow-sm ${
              toast.type === "ok"
                ? "border-amber-400/70 bg-emerald-950 text-amber-300"
                : "border-red-400 bg-red-950 text-red-200"
            }`}
          >
            {toast.text}
          </div>
        )}

        <form
          onSubmit={handleSaveSectionMeta}
          className="mb-6 rounded-2xl border border-emerald-950/15 bg-emerald-50/50 p-4 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-xs font-bold text-emerald-950 mb-1">
              মেইন পেজ Gift সেকশনের শিরোনাম
            </label>
            <input
              type="text"
              value={sectionConfig.title}
              onChange={(e) =>
                setSectionConfig((prev) => ({ ...prev, title: e.target.value }))
              }
              className="w-full rounded-xl border border-emerald-950/20 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-bold text-emerald-950 mb-1">
              সাব-টাইটেল
            </label>
            <input
              type="text"
              value={sectionConfig.subtitle}
              onChange={(e) =>
                setSectionConfig((prev) => ({
                  ...prev,
                  subtitle: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-emerald-950/20 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-emerald-950/20 bg-white px-4 py-2 text-xs sm:text-sm font-extrabold text-emerald-950 hover:bg-amber-100 cursor-pointer"
          >
            হেডিং সেভ
          </button>
        </form>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mb-8 rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-6 shadow-[0_10px_28px_-12px_rgba(6,78,59,0.2)]"
        >
          <h2 className="text-base font-extrabold text-emerald-950 mb-4">
            {editingId
              ? "গিফট প্রোডাক্ট এডিট করুন"
              : "নতুন গিফট প্রোডাক্ট যোগ করুন"}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                গিফটের নাম *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: Bijoy Dibos Premium Gift Box"
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                মূল দাম (৳) *
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="1200"
                min="1"
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                ডিসকাউন্ট দাম (৳)
              </label>
              <input
                type="number"
                value={discountPrice}
                onChange={(e) => setDiscountPrice(e.target.value)}
                placeholder="990 (optional)"
                min="0"
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                স্টক পরিমাণ
              </label>
              <input
                type="number"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                min="0"
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                ব্যাজ টেক্সট
              </label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="Gift Ready / Free Wrap"
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                গ্যালারি থেকে ছবি দিন
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleGalleryChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-950/35 bg-emerald-50/50 px-3 py-2 text-left text-xs sm:text-sm font-bold text-emerald-950 hover:border-amber-500 hover:bg-amber-50 transition cursor-pointer"
              >
                <span className="truncate">
                  {uploadingImage
                    ? "ছবি প্রসেস হচ্ছে..."
                    : imageFileName || "🖼️ গ্যালারি খুলুন (Click to pick photo)"}
                </span>
                <span className="shrink-0 rounded-lg bg-emerald-950 px-2.5 py-1 text-[11px] font-extrabold text-amber-300">
                  Browse
                </span>
              </button>
            </div>

            {image && (
              <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-3 rounded-xl border border-emerald-950/15 bg-slate-50 p-2.5">
                <img
                  src={image}
                  alt="Preview"
                  className="h-16 w-16 rounded-lg object-cover border border-amber-400/60 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-emerald-950 truncate">
                    {imageFileName || "Selected Gift Photo"}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    সেভ করলে মেইন পেজের Gift সেকশনে এই ছবি দেখাবে।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImage("");
                    setImageFileName("");
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  ছবি সরাও
                </button>
              </div>
            )}

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                ছোট বিবরণ (Optional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="গিফট বক্সে কী কী থাকছে সংক্ষেপে লিখুন..."
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-950 cursor-pointer">
              <input
                type="checkbox"
                checked={showOnHome}
                onChange={(e) => setShowOnHome(e.target.checked)}
                className="h-4 w-4 accent-emerald-900"
              />
              মেইন পেজের Gift সেকশনে দেখাও
            </label>

            <div className="flex items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  বাতিল
                </button>
              )}
              <button
                type="submit"
                disabled={uploadingImage}
                className="rounded-xl bg-gradient-to-r from-emerald-950 to-emerald-900 px-5 py-2 text-xs sm:text-sm font-extrabold text-amber-300 border border-amber-400/50 shadow-sm hover:from-amber-400 hover:to-amber-300 hover:text-emerald-950 transition-all cursor-pointer disabled:opacity-50"
              >
                {editingId ? "আপডেট করুন" : "গিফট যোগ করুন"}
              </button>
            </div>
          </div>
        </form>

        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-emerald-950">
            সব গিফট প্রোডাক্ট
          </h2>
          {gifts.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllGifts}
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
            >
              সব ডিলিট করুন
            </button>
          )}
        </div>

        {gifts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-950/25 bg-emerald-50/40 p-8 text-center text-sm font-semibold text-emerald-900">
            এখনো কোনো গিফট প্রোডাক্ট যোগ করা হয়নি।
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gifts.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-emerald-950/15 bg-white p-3 shadow-sm"
              >
                <div>
                  <div className="relative h-44 w-full overflow-hidden rounded-xl bg-emerald-950/[0.04] mb-3">
                    <span className="absolute left-2 top-2 rounded-full border border-amber-400/60 bg-emerald-950 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                      {item.badge || "Gift"}
                    </span>
                    <img
                      src={item.image || "/logo.png"}
                      alt={item.name}
                      className="h-full w-full object-cover object-top"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "/logo.png";
                      }}
                    />
                  </div>

                  <h3 className="font-bold text-sm text-emerald-950 line-clamp-1">
                    {item.name}
                  </h3>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-base font-black text-emerald-950">
                      ৳{(item.discountPrice ?? item.price).toLocaleString()}
                    </span>
                    {item.discountPrice && item.discountPrice < item.price && (
                      <span className="text-xs text-slate-400 line-through">
                        ৳{item.price.toLocaleString()}
                      </span>
                    )}
                    <span className="ml-auto text-[11px] font-bold text-emerald-800">
                      Stock: {item.stock}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-emerald-950/10 pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleToggleHome(item.id)}
                    className={`flex-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer border ${
                      item.showOnHome
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "border-slate-300 bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.showOnHome ? "Item: ON" : "Item: OFF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="rounded-lg border border-amber-400/70 bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-emerald-950 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}