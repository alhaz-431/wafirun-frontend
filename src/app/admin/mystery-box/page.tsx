"use client";

import React, { useEffect, useState } from "react";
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
    // storage quota fallback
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
  const [description, setDescription] = useState("");
  const [productLink, setProductLink] = useState("");
  const [offerTag, setOfferTag] = useState("");
  const [offerBadge, setOfferBadge] = useState("");
  const [offerNote, setOfferNote] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setItems(readItems());
  }, []);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setPrice("");
    setRegularPrice("");
    setImageUrl("");
    setImageName("");
    setDescription("");
    setProductLink("");
    setOfferTag("");
    setOfferBadge("");
    setOfferNote("");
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
      setMessage("ছবি প্রসেস করা যায়নি, অন্য ছবি চেষ্টা করুন।");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanPrice = Number(price);
    const cleanRegular = regularPrice ? Number(regularPrice) : undefined;

    if (!cleanTitle || !Number.isFinite(cleanPrice) || cleanPrice <= 0) {
      setMessage("সঠিক নাম ও বিক্রয় মূল্য দিন।");
      return;
    }

    const payload: MysteryBoxItem = {
      id: editingId || `mb_${Date.now()}`,
      title: cleanTitle,
      price: cleanPrice,
      regularPrice:
        cleanRegular && cleanRegular > cleanPrice ? cleanRegular : undefined,
      imageUrl: imageUrl.trim() || "/logo.png",
      description: description.trim() || undefined,
      productLink: productLink.trim() || undefined,
      offerTag: offerTag.trim() || undefined,
      offerBadge: offerBadge.trim() || undefined,
      offerNote: offerNote.trim() || undefined,
      isActive,
      createdAt: new Date().toISOString(),
    };

    const next = editingId
      ? items.map((item) => (item.id === editingId ? payload : item))
      : [payload, ...items];

    setItems(next);
    saveItems(next);
    setMessage(
      editingId
        ? "মিস্ট্রি বক্স ও অফার আপডেট হয়েছে।"
        : "নতুন মিস্ট্রি বক্স ও অফার যুক্ত হয়েছে।"
    );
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
    setDescription(item.description || "");
    setProductLink(item.productLink || "");
    setOfferTag(item.offerTag || "");
    setOfferBadge(item.offerBadge || "");
    setOfferNote(item.offerNote || "");
    setIsActive(item.isActive);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleDelete(id: string) {
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    saveItems(next);
    if (editingId === id) resetForm();
  }

  function toggleActive(id: string) {
    const next = items.map((item) =>
      item.id === id ? { ...item, isActive: !item.isActive } : item
    );
    setItems(next);
    saveItems(next);
  }

  return (
    <AdminShell
      title="Mystery Box ম্যানেজমেন্ট"
      subtitle="এখান থেকে যোগ করা মিস্ট্রি বক্স ও অফার সরাসরি মেইন পেজে দেখাবে।"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Add / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-sm space-y-4"
        >
          <h2 className="text-base font-extrabold text-emerald-950">
            {editingId ? "মিস্ট্রি বক্স এডিট করুন" : "নতুন মিস্ট্রি বক্স যোগ করুন"}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                নাম *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: Mystery Box 5 Piece Combo"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                required
              />
            </div>

            {/* Gallery Picker */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                গ্যালারি থেকে ছবি নির্বাচন করুন
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-emerald-900/35 bg-emerald-50/50 p-2">
                <label className="shrink-0 cursor-pointer rounded-lg bg-emerald-950 px-3.5 py-2 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition">
                  {uploadingImage ? "লোড হচ্ছে..." : "📷 গ্যালারি খুলুন"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleGalleryPick}
                    className="hidden"
                  />
                </label>

                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {imageUrl ? (
                    <>
                      <img
                        src={imageUrl}
                        alt="Preview"
                        className="h-10 w-10 rounded-lg object-cover border border-emerald-950/15 shrink-0"
                      />
                      <span className="text-xs font-semibold text-emerald-950 truncate">
                        {imageName || "ছবি যুক্ত হয়েছে"}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setImageUrl("");
                          setImageName("");
                        }}
                        className="ml-auto text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        সরান
                      </button>
                    </>
                  ) : (
                    <span className="text-xs text-slate-500 truncate">
                      ক্লিক করলে গ্যালারি থেকে ছবি আসবে
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                বিক্রয় মূল্য (৳) *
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
                আগের মূল্য (৳) — ঐচ্ছিক
              </label>
              <input
                type="number"
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value)}
                placeholder="1040"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                অফার ট্যাগ — ঐচ্ছিক
              </label>
              <input
                type="text"
                value={offerTag}
                onChange={(e) => setOfferTag(e.target.value)}
                placeholder="যেমন: Flash Offer, Combo Deal"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                কার্ড অফার ব্যাজ — ঐচ্ছিক
              </label>
              <input
                type="text"
                value={offerBadge}
                onChange={(e) => setOfferBadge(e.target.value)}
                placeholder="যেমন: Buy 1 Get 1, -50%"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                সেকশন অফার নোট — ঐচ্ছিক
              </label>
              <input
                type="text"
                value={offerNote}
                onChange={(e) => setOfferNote(e.target.value)}
                placeholder="যেমন: আজকের ফ্ল্যাশ সেলে ফ্রি গিফট!"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                প্রোডাক্ট/চেকআউট লিংক — ঐচ্ছিক
              </label>
              <input
                type="text"
                value={productLink}
                onChange={(e) => setProductLink(e.target.value)}
                placeholder="/products/mystery-box-5-piece"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1 sm:col-span-2">
              <input
                id="mystery-active"
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-emerald-800"
              />
              <label
                htmlFor="mystery-active"
                className="text-sm font-semibold text-slate-800"
              >
                মেইন পেজে দেখাও (Active)
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              সংক্ষিপ্ত বিবরণ — ঐচ্ছিক
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="যেমন: স্টকে থাকা যেকোনো ৫ পিস প্রিমিয়াম টি-শার্ট"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              className="rounded-xl bg-emerald-950 px-5 py-2 text-sm font-extrabold text-amber-300 hover:bg-emerald-900 cursor-pointer"
            >
              {editingId ? "আপডেট করুন" : "যোগ করুন"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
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

        {/* List */}
        <div className="space-y-3">
          <h2 className="text-base font-extrabold text-emerald-950">
            সকল মিস্ট্রি বক্স ({items.length})
          </h2>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
              এখনো কোনো মিস্ট্রি বক্স যোগ করা হয়নি।
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => {
                const discount =
                  item.regularPrice && item.regularPrice > item.price
                    ? Math.round(
                        ((item.regularPrice - item.price) / item.regularPrice) *
                          100
                      )
                    : 0;
                const badgeText =
                  item.offerBadge ||
                  item.offerTag ||
                  (discount > 0 ? `-${discount}%` : "");

                return (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col"
                  >
                    <div className="relative h-44 bg-emerald-50">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover object-top"
                      />
                      {badgeText && (
                        <span className="absolute left-2 top-2 rounded-md bg-rose-600 px-2 py-0.5 text-xs font-black text-white">
                          {badgeText}
                        </span>
                      )}
                      <span
                        className={`absolute right-2 top-2 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          item.isActive
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-700 text-slate-200"
                        }`}
                      >
                        {item.isActive ? "Active" : "Hidden"}
                      </span>
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        {item.offerNote && (
                          <p className="mb-1 text-[11px] font-bold text-rose-600">
                            🔥 {item.offerNote}
                          </p>
                        )}
                        <h3 className="font-extrabold text-sm text-emerald-950">
                          {item.title}
                        </h3>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-base font-black text-emerald-900">
                            ৳{item.price.toLocaleString("en-IN")}
                          </span>
                          {item.regularPrice &&
                            item.regularPrice > item.price && (
                              <span className="text-xs text-slate-400 line-through">
                                ৳{item.regularPrice.toLocaleString("en-IN")}
                              </span>
                            )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => toggleActive(item.id)}
                          className="flex-1 rounded-lg border border-slate-300 py-1.5 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {item.isActive ? "Hide" : "Show"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="flex-1 rounded-lg bg-amber-400 py-1.5 font-extrabold text-emerald-950 hover:bg-amber-300 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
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