"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

const CATEGORY_IMAGE_MAP_KEY = "wafiran_category_images_v1";
const CATEGORIES_CACHE_KEY = "wafiran_categories_cache_v1";
const CATEGORIES_CHANNEL_NAME = "wafiran_categories_sync";

function getEntityId(item: any): string {
  return String(item?.id ?? item?._id ?? "").trim();
}

function makeSlug(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function extractCategories(res: any): any[] {
  const raw =
    res?.data?.categories ||
    res?.data?.data ||
    res?.categories ||
    (Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
  return Array.isArray(raw) ? raw : [];
}

function readCategoryImageMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CATEGORY_IMAGE_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveCategoryImageMap(entries: Array<{ id?: string; slug?: string; name?: string; image: string }>) {
  if (typeof window === "undefined") return;
  try {
    const current = readCategoryImageMap();
    for (const e of entries) {
      if (!e.image) continue;
      if (e.id) current[`id:${e.id.trim()}`] = e.image;
      if (e.slug) current[`slug:${e.slug.trim().toLowerCase()}`] = e.image;
      if (e.name) current[`name:${e.name.trim().toLowerCase()}`] = e.image;
    }
    localStorage.setItem(CATEGORY_IMAGE_MAP_KEY, JSON.stringify(current));
  } catch {
    // ignore storage quota errors
  }
}

function resolveCategoryImage(cat: any, imgMap: Record<string, string>): string {
  const direct =
    cat?.image || cat?.imageUrl || cat?.thumbnail || cat?.banner || cat?.iconUrl;
  if (typeof direct === "string" && direct.trim()) return direct.trim();

  const id = getEntityId(cat);
  const slug = String(cat?.slug || "").trim().toLowerCase();
  const name = String(cat?.name || "").trim().toLowerCase();

  return (
    (id && imgMap[`id:${id}`]) ||
    (slug && imgMap[`slug:${slug}`]) ||
    (name && imgMap[`name:${name}`]) ||
    "/logo.png"
  );
}

async function compressImageFile(file: File, maxDim = 640, quality = 0.72): Promise<string> {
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

function notifyCategorySync(cats: any[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(cats));
    window.dispatchEvent(new Event("wafiran:categories-updated"));
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel(CATEGORIES_CHANNEL_NAME);
      bc.postMessage("updated");
      bc.close();
    }
  } catch {
    // ignore
  }
}

export default function AdminCategoriesPage() {
  const apiAny = api as any;

  const [categories, setCategories] = useState<any[]>([]);
  const [imageMap, setImageMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [imageDataUrl, setImageDataUrl] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadCategories = useCallback(async () => {
    setLoading(true);
    const localMap = readCategoryImageMap();
    setImageMap(localMap);

    try {
      const res =
        typeof apiAny.getCategories === "function"
          ? await apiAny.getCategories()
          : await fetch(`${API_BASE}/categories`, { cache: "no-store" }).then(
              (r) => r.json()
            );
      const list = extractCategories(res).map((c) => ({
        ...c,
        image: resolveCategoryImage(c, localMap),
      }));
      setCategories(list);
      notifyCategorySync(list);
    } catch (err: any) {
      console.error("Failed to load categories:", err);
      setMsg({
        type: "err",
        text: err?.message || "ক্যাটাগরি লোড করা যায়নি।",
      });
    } finally {
      setLoading(false);
    }
  }, [apiAny]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  async function handleGalleryPick(e: React.ChangeEvent<HTMLInputElement>) {
    setMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMsg({ type: "err", text: "শুধুমাত্র ছবি সিলেক্ট করুন।" });
      e.target.value = "";
      return;
    }

    try {
      const compressed = await compressImageFile(file);
      setImageDataUrl(compressed);
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "ছবি সিলেক্ট করতে সমস্যা হয়েছে।",
      });
    } finally {
      e.target.value = "";
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setSubmitting(true);

    try {
      const trimmedName = name.trim();
      if (!trimmedName) {
        throw new Error("ক্যাটাগরির নাম দিন।");
      }

      const finalSlug =
        slug.trim() || makeSlug(trimmedName) || `category-${Date.now()}`;

      const payload: Record<string, any> = {
        name: trimmedName,
        slug: finalSlug,
      };
      if (imageDataUrl) {
        payload.image = imageDataUrl;
        payload.imageUrl = imageDataUrl;
      }

      const token = getToken();
      let createdRes: any = null;

      if (typeof apiAny.createCategory === "function") {
        createdRes = await apiAny.createCategory(payload, token);
      } else {
        const res = await fetch(`${API_BASE}/categories`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || data?.success === false) {
          throw new Error(data?.message || "ক্যাটাগরি তৈরি করা যায়নি।");
        }
        createdRes = data;
      }

      const createdObj =
        createdRes?.data?.category || createdRes?.data || createdRes?.category;

      if (imageDataUrl) {
        saveCategoryImageMap([
          {
            id: getEntityId(createdObj),
            slug: finalSlug,
            name: trimmedName,
            image: imageDataUrl,
          },
        ]);
      }

      setName("");
      setSlug("");
      setSlugEdited(false);
      setImageDataUrl("");
      setMsg({
        type: "ok",
        text: `"${trimmedName}" ক্যাটাগরি ছবিসহ যুক্ত হয়েছে — মেইন পেজে দেখাবে।`,
      });
      await loadCategories();
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "ক্যাটাগরি যুক্ত করতে সমস্যা হয়েছে।",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteCategory(cat: any) {
    const cid = getEntityId(cat);
    const cname = String(cat?.name || "Category");
    if (!cid) return;

    const confirmed = window.confirm(
      `"${cname}" ক্যাটাগরিটি মুছে ফেলতে চান? ডিলিট করলে মেইন পেজ ও প্রোডাক্ট পেজ থেকে সরে যাবে।`
    );
    if (!confirmed) return;

    setDeletingId(cid);
    setMsg(null);

    try {
      const token = getToken();

      if (typeof apiAny.deleteCategory === "function") {
        await apiAny.deleteCategory(cid, token);
      } else {
        const res = await fetch(`${API_BASE}/categories/${encodeURIComponent(cid)}`, {
          method: "DELETE",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || data?.success === false) {
          throw new Error(data?.message || "ক্যাটাগরি ডিলিট করা যায়নি।");
        }
      }

      const nextList = categories.filter((item) => getEntityId(item) !== cid);
      setCategories(nextList);
      notifyCategorySync(nextList);
      setMsg({
        type: "ok",
        text: `"${cname}" ক্যাটাগরিটি মুছে ফেলা হয়েছে।`,
      });
    } catch (err: any) {
      setMsg({
        type: "err",
        text:
          err?.message ||
          "ক্যাটাগরি ডিলিট করা যায়নি (এই ক্যাটাগরিতে প্রোডাক্ট থাকলে আগে সরান বা ব্যাকএন্ড চেক করুন)।",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AdminShell
      title="ক্যাটাগরি ম্যানেজমেন্ট"
      subtitle="গ্যালারি থেকে ছবি দিয়ে ক্যাটাগরি যোগ ও ডিলিট করুন"
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-4 sm:p-6 text-white shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/logo.png"
              alt="WafiRan"
              className="h-11 w-11 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/50 shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                ✦ WafiRan Categories
              </p>
              <h1 className="mt-0.5 text-lg sm:text-2xl font-black tracking-tight">
                ক্যাটাগরি ম্যানেজমেন্ট
              </h1>
              <p className="text-xs text-emerald-100/85">
                বক্সে ক্লিক করে গ্যালারি থেকে ছবি দিন; মেইন পেজে কার্ড আকারে দেখাবে।
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/admin/products"
              className="rounded-xl border border-amber-400/45 bg-emerald-950/70 px-3.5 py-2 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition"
            >
              প্রোডাক্ট পেজ
            </Link>
            <Link
              href="/#categories"
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
            >
              মেইন পেজ →
            </Link>
          </div>
        </div>

        {msg && (
          <div
            className={`rounded-xl border p-3.5 text-xs font-bold flex items-center justify-between gap-2 ${
              msg.type === "ok"
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <span className="break-words">{msg.text}</span>
            <button
              type="button"
              onClick={() => setMsg(null)}
              className="font-black cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Add Category Form */}
          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-5 rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-4 h-fit"
          >
            <h2 className="text-base font-extrabold text-emerald-950 border-b border-slate-100 pb-3">
              নতুন ক্যাটাগরি যুক্ত করুন
            </h2>

            {/* Clickable Gallery Picker Box */}
            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                ক্যাটাগরির ছবি (গ্যালারি থেকে সিলেক্ট করুন)
              </label>
              <label className="group relative flex h-44 w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-emerald-950/25 bg-emerald-50/40 transition hover:border-amber-400 hover:bg-amber-50/40">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleGalleryPick}
                  className="sr-only"
                />
                {imageDataUrl ? (
                  <>
                    <img
                      src={imageDataUrl}
                      alt="Category Preview"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-emerald-950/80 px-3 py-1.5 text-[11px] font-bold text-amber-300">
                      <span>ছবি বদলাতে ক্লিক করুন</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setImageDataUrl("");
                        }}
                        className="rounded bg-rose-600 px-2 py-0.5 text-[10px] text-white cursor-pointer"
                      >
                        সরান
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 px-4 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950 text-xl text-amber-300 shadow-sm group-hover:scale-105 transition">
                      🖼️
                    </span>
                    <span className="text-xs font-extrabold text-emerald-950">
                      গ্যালারি খুলতে এখানে ক্লিক করুন
                    </span>
                    <span className="text-[11px] text-slate-500">
                      JPG, PNG, WEBP (অটো-কমপ্রেস হবে)
                    </span>
                  </div>
                )}
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                ক্যাটাগরির নাম *
              </label>
              <input
                type="text"
                required
                placeholder="যেমন: Panjabi, Winter Wear, Gadget"
                value={name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setName(nextName);
                  if (!slugEdited) {
                    setSlug(makeSlug(nextName));
                  }
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                স্লাগ (Slug)
              </label>
              <input
                type="text"
                placeholder="panjabi-collection"
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(e.target.value);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 py-3 text-sm font-black text-emerald-950 shadow-xs hover:brightness-105 disabled:opacity-60 transition cursor-pointer"
            >
              {submitting ? "সেভ হচ্ছে..." : "ক্যাটাগরি যুক্ত করুন"}
            </button>
          </form>

          {/* Category List */}
          <div className="lg:col-span-7 rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-emerald-950">
                বিদ্যমান ক্যাটাগরিসমূহ ({categories.length})
              </h2>
              <button
                type="button"
                onClick={loadCategories}
                className="rounded-lg border border-emerald-950/15 bg-emerald-50/60 px-3 py-1.5 text-xs font-extrabold text-emerald-950 hover:border-amber-400 hover:bg-amber-100 transition cursor-pointer"
              >
                রিফ্রেশ
              </button>
            </div>

            {loading ? (
              <p className="rounded-xl bg-emerald-50/50 p-4 text-xs font-semibold text-emerald-950">
                ক্যাটাগরি লোড হচ্ছে...
              </p>
            ) : categories.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                এখনো কোনো ক্যাটাগরি যুক্ত করা হয়নি।
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {categories.map((cat, idx) => {
                  const cid = getEntityId(cat);
                  const isDeleting = deletingId === cid;
                  const imgSrc = resolveCategoryImage(cat, imageMap);

                  return (
                    <div
                      key={cid || idx}
                      className="group relative overflow-hidden rounded-2xl border border-emerald-950/15 bg-white shadow-xs hover:border-amber-400 transition flex flex-col"
                    >
                      <div className="relative h-32 w-full bg-slate-100 overflow-hidden">
                        <img
                          src={imgSrc}
                          alt={cat.name || "Category"}
                          className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = "/logo.png";
                          }}
                        />
                        <button
                          type="button"
                          disabled={isDeleting || !cid}
                          onClick={() => handleDeleteCategory(cat)}
                          className="absolute right-2 top-2 rounded-lg bg-rose-600/95 px-2.5 py-1 text-[11px] font-extrabold text-white shadow hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                        >
                          {isDeleting ? "..." : "ডিলিট"}
                        </button>
                      </div>

                      <div className="p-2.5">
                        <p className="font-extrabold text-sm text-emerald-950 truncate">
                          {cat.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {cat.slug || ""}
                        </p>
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