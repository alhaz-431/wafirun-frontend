"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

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
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res =
        typeof apiAny.getCategories === "function"
          ? await apiAny.getCategories()
          : await fetch(`${API_BASE}/categories`, { cache: "no-store" }).then(
              (r) => r.json()
            );
      const list = extractCategories(res);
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

      const token = getToken();

      if (typeof apiAny.createCategory === "function") {
        await apiAny.createCategory(payload, token);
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
      }

      setName("");
      setSlug("");
      setSlugEdited(false);
      setMsg({
        type: "ok",
        text: `"${trimmedName}" ক্যাটাগরি যুক্ত হয়েছে — মেইন পেজে দেখাবে।`,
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
        const res = await fetch(
          `${API_BASE}/categories/${encodeURIComponent(cid)}`,
          {
            method: "DELETE",
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          }
        );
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
      subtitle="ক্যাটাগরির নাম ও স্লাগ দিয়ে যুক্ত ও ডিলিট করুন"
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
                ক্যাটাগরি যোগ বা ডিলিট করুন; মেইন পেজের ক্যাটাগরি বারে আপডেট হবে।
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

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                ক্যাটাগরির নাম *
              </label>
              <input
                type="text"
                required
                placeholder="যেমন: Panjabi, Winter Wear, Mystery Box"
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories.map((cat, idx) => {
                  const cid = getEntityId(cat);
                  const isDeleting = deletingId === cid;

                  return (
                    <div
                      key={cid || idx}
                      className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/30 px-3.5 py-3 hover:border-amber-400 transition"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-sm text-emerald-950 truncate">
                          {cat.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {cat.slug || ""}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isDeleting || !cid}
                        onClick={() => handleDeleteCategory(cat)}
                        className="shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                      >
                        {isDeleting ? "..." : "ডিলিট"}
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