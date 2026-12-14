"use client";

import React, { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";

function getEntityId(item: any): string {
  return String(item?.id ?? item?._id ?? "");
}

function makeSlug(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function AdminCategoriesPage() {
  const apiAny = api as any;

  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
    try {
      const res = await api.getCategories();
      const list =
        (res as any)?.data?.categories ||
        (res as any)?.data?.data ||
        (Array.isArray((res as any)?.data) ? (res as any).data : []);
      setCategories(Array.isArray(list) ? list : []);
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

      if (typeof apiAny.createCategory === "function") {
        await apiAny.createCategory(payload, token);
      } else {
        const baseUrl =
          process.env.NEXT_PUBLIC_API_URL ||
          "https://wafiranbackend-1.onrender.com/api/v1";
        const res = await fetch(`${baseUrl}/categories`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || "ক্যাটাগরি তৈরি করা যায়নি।");
        }
      }

      setName("");
      setSlug("");
      setSlugEdited(false);
      setImage("");
      setMsg({ type: "ok", text: "নতুন ক্যাটাগরি সফলভাবে যুক্ত হয়েছে।" });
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

  return (
    <AdminShell
      title="ক্যাটাগরি ম্যানেজমেন্ট"
      subtitle="নতুন ক্যাটাগরি যোগ করুন এবং বিদ্যমান ক্যাটাগরির তালিকা দেখুন"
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Add Category Form */}
        <form
          onSubmit={handleCreateCategory}
          className="lg:col-span-5 rounded-2xl border bg-white p-5 shadow-2xs space-y-3.5"
        >
          <h2 className="text-base font-extrabold text-emerald-950">
            নতুন ক্যাটাগরি যুক্ত করুন
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ক্যাটাগরির নাম *
            </label>
            <input
              type="text"
              required
              placeholder="যেমন: ফ্যাশন, গ্যাজেট"
              value={name}
              onChange={(e) => {
                const nextName = e.target.value;
                setName(nextName);
                if (!slugEdited) {
                  setSlug(makeSlug(nextName));
                }
              }}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              স্লাগ (Slug)
            </label>
            <input
              type="text"
              placeholder="fashion-items"
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(e.target.value);
              }}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ছবির URL (ঐচ্ছিক)
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:bg-slate-300 transition"
          >
            {submitting ? "সেভ হচ্ছে..." : "ক্যাটাগরি যুক্ত করুন"}
          </button>
        </form>

        {/* Category List */}
        <div className="lg:col-span-7 rounded-2xl border bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-emerald-950">
              বিদ্যমান ক্যাটাগরিসমূহ ({categories.length})
            </h2>
            <button
              type="button"
              onClick={loadCategories}
              className="rounded-lg border px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              রিফ্রেশ
            </button>
          </div>

          {loading ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              ক্যাটাগরি লোড হচ্ছে...
            </p>
          ) : categories.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              এখনো কোনো ক্যাটাগরি যুক্ত করা হয়নি।
            </p>
          ) : (
            <div className="divide-y">
              {categories.map((cat, idx) => (
                <div
                  key={getEntityId(cat) || idx}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="h-10 w-10 rounded-lg object-cover border shrink-0"
                      />
                    ) : null}
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">
                        {cat.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {cat.slug || ""}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}