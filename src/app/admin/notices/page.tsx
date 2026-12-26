"use client";

import React, { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";

export interface NoticeItem {
  id: string;
  title: string;
  message: string;
  type: "info" | "offer" | "warning";
  ctaLabel?: string;
  ctaHref?: string;
  active: boolean;
  createdAt: string;
}

export const NOTICES_STORAGE_KEY = "wafiran_notices_v1";
export const NOTICES_CHANNEL_NAME = "wafiran_notices_sync";
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

export function readNoticesFromStorage(): NoticeItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(NOTICES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapApiNotice(row: any): NoticeItem {
  const rawType = String(row?.type || "info").toLowerCase();
  const type: NoticeItem["type"] =
    rawType === "warning" || rawType === "offer" ? rawType : "info";

  return {
    id: String(row?.id ?? row?._id ?? `notice-${Date.now()}`),
    title: String(row?.title || ""),
    message: String(row?.message || ""),
    type,
    ctaLabel: row?.ctaLabel ? String(row.ctaLabel) : undefined,
    ctaHref: row?.ctaHref ? String(row.ctaHref) : undefined,
    active: row?.active !== false && row?.isActive !== false,
    createdAt: String(row?.createdAt || new Date().toISOString()),
  };
}

function broadcastNoticesSync() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("wafiran-notices-updated"));
  window.dispatchEvent(new Event("storage"));

  if (typeof BroadcastChannel !== "undefined") {
    const bc = new BroadcastChannel(NOTICES_CHANNEL_NAME);
    bc.postMessage("updated");
    bc.close();
  }
}

function saveNotices(items: NoticeItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify(items));
    broadcastNoticesSync();
  } catch {
    // ignore
  }
}

export default function AdminNoticesPage() {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<NoticeItem["type"]>("info");
  const [ctaLabel, setCtaLabel] = useState("");
  const [ctaHref, setCtaHref] = useState("/#products");
  const [active, setActive] = useState(true);
  const [noticeToast, setNoticeToast] = useState("");
  const [loading, setLoading] = useState(false);

  const showToast = (msg: string) => {
    setNoticeToast(msg);
    setTimeout(() => setNoticeToast(""), 3000);
  };

  const fetchNotices = async () => {
    try {
      const res = await fetch(`${API_BASE}/notices?all=true`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      const rows = Array.isArray(json?.data) ? json.data : [];
      const mapped = rows.map(mapApiNotice);
      setNotices(mapped);
      saveNotices(mapped);
    } catch {
      // API ফেল করলে localStorage থেকে দেখাবে
    }
  };

  useEffect(() => {
    setNotices(readNoticesFromStorage());
    fetchNotices();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setMessage("");
    setType("info");
    setCtaLabel("");
    setCtaHref("/#products");
    setActive(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      showToast("শিরোনাম এবং বিজ্ঞপ্তির লেখা অবশ্যই দিতে হবে।");
      return;
    }

    setLoading(true);
    const payload = {
      title: title.trim(),
      message: message.trim(),
      type,
      ctaLabel: ctaLabel.trim() || undefined,
      ctaHref: ctaHref.trim() || undefined,
      active,
    };

    try {
      if (editingId) {
        const res = await fetch(`${API_BASE}/notices/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Update failed");
        const json = await res.json();
        const savedItem = mapApiNotice(json?.data || { id: editingId, ...payload });
        const updated = notices.map((n) => (n.id === editingId ? savedItem : n));
        setNotices(updated);
        saveNotices(updated);
        showToast("বিজ্ঞপ্তি সার্ভারে আপডেট হয়েছে!");
      } else {
        const res = await fetch(`${API_BASE}/notices`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Create failed");
        const json = await res.json();
        const newNotice = mapApiNotice(json?.data || payload);
        const updated = [newNotice, ...notices];
        setNotices(updated);
        saveNotices(updated);
        showToast("নতুন বিজ্ঞপ্তি সার্ভারে প্রকাশ হয়েছে — সব ডিভাইসে দেখাবে!");
      }
      resetForm();
    } catch {
      showToast("সার্ভারে সেভ করা যায়নি। ব্যাকএন্ড চালু আছে কি না দেখুন।");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item: NoticeItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setMessage(item.message);
    setType(item.type);
    setCtaLabel(item.ctaLabel || "");
    setCtaHref(item.ctaHref || "/#products");
    setActive(item.active);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleActive = async (item: NoticeItem) => {
    const nextActive = !item.active;
    try {
      const res = await fetch(`${API_BASE}/notices/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextActive }),
      });
      if (!res.ok) throw new Error("Toggle failed");
      const updated = notices.map((n) =>
        n.id === item.id ? { ...n, active: nextActive } : n
      );
      setNotices(updated);
      saveNotices(updated);
      showToast(nextActive ? "বিজ্ঞপ্তি LIVE করা হয়েছে!" : "বিজ্ঞপ্তি OFF করা হয়েছে।");
    } catch {
      showToast("স্ট্যাটাস আপডেট করা যায়নি।");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/notices/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      const updated = notices.filter((n) => n.id !== id);
      setNotices(updated);
      saveNotices(updated);
      if (editingId === id) resetForm();
      showToast("বিজ্ঞপ্তি সার্ভার থেকে ডিলিট করা হয়েছে।");
    } catch {
      showToast("বিজ্ঞপ্তি ডিলিট করা যায়নি।");
    }
  };

  return (
    <AdminShell
      title="Notice & Announcement Manager"
      subtitle="প্রোডাক্ট, ডেলিভারি বা বিশেষ বিজ্ঞপ্তি দিন—সব ডিভাইসের মেইন পেজে সাথে সাথে দেখাবে।"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        {noticeToast && (
          <div className="rounded-xl border border-amber-400/60 bg-emerald-950 px-4 py-2.5 text-xs sm:text-sm font-bold text-amber-300">
            {noticeToast}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-extrabold text-emerald-950">
            {editingId ? "বিজ্ঞপ্তি এডিট করুন" : "নতুন বিজ্ঞপ্তি / নোটিশ যোগ করুন"}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                শিরোনাম *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: স্টক আপডেট / ডেলিভারি নোটিশ"
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                ধরন
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as NoticeItem["type"])}
                className="w-full rounded-xl border border-emerald-950/20 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500"
              >
                <option value="info">সাধারণ বিজ্ঞপ্তি (Info)</option>
                <option value="offer">অফার / নতুন প্রোডাক্ট (Offer)</option>
                <option value="warning">জরুরি সতর্কতা / বিলম্ব (Warning)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                বিস্তারিত বার্তা *
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="কাস্টমাররা যা জানবে তা পরিষ্কারভাবে লিখুন..."
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                বাটন টেক্সট (Optional)
              </label>
              <input
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="যেমন: প্রোডাক্ট দেখুন"
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                বাটন লিংক (Optional)
              </label>
              <input
                type="text"
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value)}
                placeholder="/#products"
                className="w-full rounded-xl border border-emerald-950/20 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-950 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 accent-emerald-900"
              />
              মেইন পেজে এখনই দেখাও
            </label>

            <div className="flex items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  বাতিল
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-gradient-to-r from-emerald-950 to-emerald-900 px-5 py-2 text-xs sm:text-sm font-extrabold text-amber-300 border border-amber-400/50 hover:from-amber-400 hover:to-amber-300 hover:text-emerald-950 disabled:opacity-60 transition cursor-pointer"
              >
                {loading
                  ? "সেভ হচ্ছে..."
                  : editingId
                  ? "আপডেট করুন"
                  : "বিজ্ঞপ্তি প্রকাশ করুন"}
              </button>
            </div>
          </div>
        </form>

        <div className="space-y-3">
          <h2 className="text-base font-extrabold text-emerald-950">
            সব বিজ্ঞপ্তি ({notices.length})
          </h2>

          {notices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-950/25 bg-emerald-50/40 p-6 text-center text-sm font-semibold text-emerald-900">
              এখনো কোনো বিজ্ঞপ্তি যোগ করা হয়নি।
            </div>
          ) : (
            notices.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-950/15 bg-white p-4 shadow-sm"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-emerald-950 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                      {item.type.toUpperCase()}
                    </span>
                    <h3 className="text-sm font-black text-emerald-950">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600">{item.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold border cursor-pointer ${
                      item.active
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "border-slate-300 bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.active ? "LIVE" : "OFF"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="rounded-lg border border-amber-400/70 bg-amber-100 px-3 py-1.5 text-xs font-bold text-emerald-950 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}