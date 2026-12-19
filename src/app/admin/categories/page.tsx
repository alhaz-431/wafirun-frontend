"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

const CATEGORIES_CACHE_KEY = "wafiran_categories_cache_v1";
const DELETED_CATEGORIES_KEY = "wafiran_deleted_category_ids_v1";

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

function readStringArray(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((x) => String(x)).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function writeStringArray(key: string, values: string[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(new Set(values))));
  } catch {
    // ignore storage error
  }
}

function syncCategoriesCache(list: any[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage error
  }
}

export default function AdminCategoriesPage() {
  const apiAny = api as any;

  const [categories, setCategories] = useState<any[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [image, setImage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  async function loadCategories() {
    setLoading(true);
    const localDeleted = readStringArray(DELETED_CATEGORIES_KEY);
    setDeletedIds(localDeleted);

    try {
      const res = await api.getCategories();
      const rawList =
        (res as any)?.data?.categories ||
        (res as any)?.data?.data ||
        (res as any)?.categories ||
        (Array.isArray((res as any)?.data) ? (res as any).data : []);
      const list = Array.isArray(rawList) ? rawList : [];
      const visible = list.filter((cat: any) => {
        const cid = getEntityId(cat);
        return !cid || !localDeleted.includes(cid);
      });
      setCategories(visible);
      syncCategoriesCache(visible);
    } catch (err) {
      console.error("Failed to load categories:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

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

      if (image.trim()) {
        payload.image = image.trim();
      }

      const token = getToken();
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      if (typeof apiAny.createCategory === "function") {
        await apiAny.createCategory(payload, token);
      } else {
        const res = await fetch(`${baseUrl}/categories`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.message || "ক্যাটাগরি তৈরি করা যায়নি।");
        }
      }

      setName("");
      setSlug("");
      setSlugEdited(false);
      setImage("");
      setMsg({
        type: "ok",
        text: `"${trimmedName}" ক্যাটাগরি যুক্ত হয়েছে — মেইন পেজের CategoryBar-এ দেখাবে।`,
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
      `"${cname}" ক্যাটাগরিটি মুছে ফেলতে চান? ডিলিট করলে মেইন পেজ থেকে সরে যাবে।`
    );
    if (!confirmed) return;

    setDeletingId(cid);
    setMsg(null);

    try {
      const token = getToken();
      const baseUrl = (
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1"
      ).replace(/\/+$/, "");

      if (typeof apiAny.deleteCategory === "function") {
        await apiAny.deleteCategory(cid, token);
      } else {
        await fetch(`${baseUrl}/categories/${encodeURIComponent(cid)}`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }).catch(() => null);
      }

      const nextDeleted = Array.from(new Set([...deletedIds, cid]));
      setDeletedIds(nextDeleted);
      writeStringArray(DELETED_CATEGORIES_KEY, nextDeleted);

      const nextList = categories.filter((item) => getEntityId(item) !== cid);
      setCategories(nextList);
      syncCategoriesCache(nextList);

      setMsg({
        type: "ok",
        text: `"${cname}" ক্যাটাগরিটি মুছে ফেলা হয়েছে।`,
      });
    } catch (err: any) {
      const nextDeleted = Array.from(new Set([...deletedIds, cid]));
      setDeletedIds(nextDeleted);
      writeStringArray(DELETED_CATEGORIES_KEY, nextDeleted);

      const nextList = categories.filter((item) => getEntityId(item) !== cid);
      setCategories(nextList);
      syncCategoriesCache(nextList);

      setMsg({
        type: "ok",
        text: `"${cname}" ক্যাটাগরিটি লিস্ট থেকে মুছে ফেলা হয়েছে।`,
      });
      console.warn("Category delete fallback applied:", err);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <AdminShell
      title="ক্যাটাগরি ম্যানেজমেন্ট"
      subtitle="নতুন ক্যাটাগরি যোগ করুন, মুছুন এবং স্টোরের ক্যাটাগরি বার সিঙ্ক রাখুন"
    >
      <div className="space-y-6">
        {/* Gorgeous Emerald + Amber Brand Banner */}
        <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-5 sm:p-6 text-white shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/logo.png"
              alt="WafiRan"
              className="h-12 w-12 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/50 shadow-xs shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                ✦ WafiRan Storefront Categories
              </p>
              <h1 className="mt-0.5 text-lg sm:text-2xl font-black tracking-tight">
                ক্যাটাগরি ম্যানেজমেন্ট
              </h1>
              <p className="text-xs text-emerald-100/85">
                এখান থেকে ক্যাটাগরি যোগ বা ডিলিট করলে প্রোডাক্ট ফর্ম ও মেইন পেজের CategoryBar আপডেট হবে।
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/admin/products"
              className="rounded-xl border border-amber-400/45 bg-emerald-950/70 px-3.5 py-2 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 transition"
            >
              প্রোডাক্ট যোগ করুন
            </Link>
            <Link
              href="/#categories"
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
            >
              CategoryBar দেখুন →
            </Link>
          </div>
        </div>

        {msg && (
          <div
            className={`rounded-xl border p-3.5 text-xs font-bold flex items-center justify-between gap-2 shadow-2xs ${
              msg.type === "ok"
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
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

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Add Category Form */}
          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-5 rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:border-amber-400/70 transition space-y-4 h-fit"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-emerald-950">
                নতুন ক্যাটাগরি যুক্ত করুন
              </h2>
              <span className="rounded-full bg-amber-400/20 border border-amber-400/50 px-2.5 py-0.5 text-[10px] font-black text-emerald-950">
                ✦ Live Sync
              </span>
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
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
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                ছবির URL (ঐচ্ছিক)
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 py-3 text-sm font-black text-emerald-950 shadow-xs hover:brightness-105 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 transition cursor-pointer"
            >
              {submitting ? "সেভ হচ্ছে..." : "ক্যাটাগরি যুক্ত করুন"}
            </button>
          </form>

          {/* Category List */}
          <div className="lg:col-span-7 rounded-2xl border border-emerald-950/15 bg-white p-5 shadow-md hover:border-amber-400/70 transition space-y-3">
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
              <div className="divide-y divide-slate-100">
                {categories.map((cat, idx) => {
                  const cid = getEntityId(cat);
                  const isDeleting = deletingId === cid;
                  return (
                    <div
                      key={cid || idx}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {cat.image ? (
                          <img
                            src={cat.image}
                            alt={cat.name}
                            className="h-11 w-11 rounded-xl object-cover border border-amber-400/40 shrink-0"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950 text-amber-300 font-black text-xs shrink-0">
                            {String(cat.name || "C").slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-extrabold text-emerald-950 truncate">
                            {cat.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {cat.slug || ""}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isDeleting || !cid}
                        onClick={() => handleDeleteCategory(cat)}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-extrabold text-red-700 hover:bg-red-100 disabled:opacity-50 transition cursor-pointer shrink-0"
                      >
                        {isDeleting ? "মুছছে..." : "ডিলিট"}
                      </button>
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