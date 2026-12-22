"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { api } from "@/lib/api";
import {
  DELETED_OFFERS_KEY,
  getOfferCountdown,
  OfferCardItem,
  OfferPosition,
  readOffersFromStorage,
  writeOffersToStorage,
} from "@/lib/offers";

interface CategoryOption {
  slug: string;
  name: string;
}

const CATEGORIES_CACHE_KEY = "wafiran_categories_cache_v1";
const OFFERS_CHANNEL_NAME = "wafiran_offers_sync";
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

const FALLBACK_CATEGORIES: CategoryOption[] = [
  { slug: "t-shirt", name: "T-shirt" },
  { slug: "man-fashion", name: "Man Fashion" },
  { slug: "ladies-fashion", name: "Ladies Fashion" },
  { slug: "kids-collection", name: "Kids Collection" },
  { slug: "winter-collection", name: "Winter Collection" },
  { slug: "combo-pack", name: "Combo Pack" },
  { slug: "trousers", name: "Trousers" },
  { slug: "new-arrivals", name: "New Arrivals" },
];

const PRESET_OCCASIONS = [
  "ঈদ অফার",
  "পূজা অফার",
  "পহেলা বৈশাখ",
  "বিজয় দিবস",
  "উইন্টার সেল",
];

function getAuthHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (typeof window !== "undefined") {
    const token =
      localStorage.getItem("wafiran_token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      "";
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  return headers;
}

function readDeletedOfferIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(DELETED_OFFERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

function broadcastOffersUpdated() {
  try {
    window.dispatchEvent(new Event("wafiran-offers-updated"));
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel(OFFERS_CHANNEL_NAME);
      bc.postMessage("updated");
      bc.close();
    }
  } catch {
    // ignore
  }
}

function getPositionLabel(position: OfferPosition): string {
  if (position === "LEFT") return "বামে";
  if (position === "RIGHT") return "ডানে";
  if (position === "BOTH") return "উভয় পাশে";
  return "পপ-আপ";
}

function toBackendPosition(position: OfferPosition): "LEFT" | "RIGHT" | "BOTH" {
  if (position === "LEFT" || position === "RIGHT" || position === "BOTH") {
    return position;
  }
  return "BOTH";
}

function toSlug(value: string): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/_/g, "-");
}

function mapApiOffer(row: any): OfferCardItem {
  const discount =
    typeof row?.discountPercent === "number" && row.discountPercent > 0
      ? row.discountPercent
      : undefined;
  return {
    id: String(row?.id || `offer-${Date.now()}`),
    title: String(row?.title || ""),
    subtitle: row?.subtitle || undefined,
    badge: row?.badge || (discount ? `${discount}% ছাড়` : "বিশেষ অফার"),
    discountPercent: discount,
    categorySlug: row?.categorySlug ? toSlug(row.categorySlug) : undefined,
    position: (row?.position as OfferPosition) || "BOTH",
    ctaLabel: "কালেকশন দেখুন →",
    isEvergreen: Boolean(row?.isYearRound),
    durationHours:
      typeof row?.durationHours === "number" ? row.durationHours : undefined,
    startsAt: row?.startAt || undefined,
    endsAt: row?.endAt || undefined,
    createdAt: row?.createdAt || undefined,
    isActive: row?.isActive !== false,
  };
}

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<OfferCardItem[]>([]);
  const [categories, setCategories] =
    useState<CategoryOption[]>(FALLBACK_CATEGORIES);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [discountPercent, setDiscountPercent] = useState("30");
  const [categorySlug, setCategorySlug] = useState("t-shirt");
  const [position, setPosition] = useState<OfferPosition>("BOTH");
  const [isEvergreen, setIsEvergreen] = useState(false);
  const [durationHours, setDurationHours] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [msg, setMsg] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [nowTick, setNowTick] = useState<Date | null>(null);

  const loadOffersFromApi = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/offers`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) return;
      const json = await res.json();
      const rows = Array.isArray(json?.data) ? json.data : [];
      const deletedIds = readDeletedOfferIds();
      const mapped = rows
        .map(mapApiOffer)
        .filter((o: OfferCardItem) => !deletedIds.has(String(o.id)));
      setOffers(mapped);
      writeOffersToStorage(mapped);
    } catch {
      // keep cached offers on network failure
    }
  }, []);

  useEffect(() => {
    const cached = readOffersFromStorage();
    setOffers(cached);
    setNowTick(new Date());

    const timer = setInterval(() => setNowTick(new Date()), 60000);
    loadOffersFromApi();

    try {
      const rawCats = localStorage.getItem(CATEGORIES_CACHE_KEY);
      if (rawCats) {
        const parsed = JSON.parse(rawCats);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const mapped: CategoryOption[] = parsed
            .map((c: any) => {
              const name = String(c?.name || c?.title || "").trim();
              const slug = toSlug(c?.slug || name);
              return slug ? { slug, name: name || slug } : null;
            })
            .filter(Boolean) as CategoryOption[];
          if (mapped.length > 0) {
            setCategories(mapped);
          }
        }
      }
    } catch {
      // ignore
    }

    async function loadCategories() {
      try {
        const res = await api.getCategories();
        const list = Array.isArray((res as any)?.data)
          ? (res as any).data
          : (res as any)?.data?.categories || [];
        if (Array.isArray(list) && list.length > 0) {
          const mapped: CategoryOption[] = list
            .map((c: any) => {
              const name = String(c?.name || c?.title || "").trim();
              const slug = toSlug(c?.slug || name);
              return slug ? { slug, name: name || slug } : null;
            })
            .filter(Boolean) as CategoryOption[];
          if (mapped.length > 0) {
            setCategories(mapped);
          }
        }
      } catch {
        // keep cached or fallback categories
      }
    }

    loadCategories();

    const handleSync = () => loadOffersFromApi();
    window.addEventListener("wafiran-offers-updated", handleSync);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(OFFERS_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event?.data === "updated") handleSync();
      };
    }

    return () => {
      clearInterval(timer);
      window.removeEventListener("wafiran-offers-updated", handleSync);
      bc?.close();
    };
  }, [loadOffersFromApi]);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, CategoryOption>();
    for (const item of categories) {
      map.set(item.slug, item);
    }
    return Array.from(map.values());
  }, [categories]);

  const categoryNameMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of categoryOptions) m.set(c.slug, c.name);
    return m;
  }, [categoryOptions]);

  async function handleAddOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || saving) return;

    setSaving(true);
    const parsedDiscount = Number(discountPercent);
    const validDiscount =
      !Number.isNaN(parsedDiscount) &&
      parsedDiscount > 0 &&
      parsedDiscount <= 95
        ? parsedDiscount
        : 0;

    const parsedDuration = Number(durationHours);
    const validDuration =
      !isEvergreen && !Number.isNaN(parsedDuration) && parsedDuration > 0
        ? parsedDuration
        : undefined;

    const startIso =
      !isEvergreen && startsAt ? new Date(startsAt).toISOString() : undefined;
    const endIso =
      !isEvergreen && !validDuration && endsAt
        ? new Date(endsAt).toISOString()
        : undefined;

    const normalizedSlug = categorySlug ? toSlug(categorySlug) : undefined;

    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      badge: validDiscount > 0 ? `${validDiscount}% ছাড়` : "বিশেষ অফার",
      discountPercent: validDiscount,
      categorySlug: normalizedSlug,
      position: toBackendPosition(position),
      isActive: true,
      isYearRound: isEvergreen,
      durationHours: validDuration,
      startAt: startIso,
      endAt: endIso,
    };

    try {
      const res = await fetch(`${API_BASE}/offers`, {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const reason = json?.message || json?.error || `HTTP ${res.status}`;
        throw new Error(reason);
      }

      const created = mapApiOffer(json?.data || payload);
      const next = [created, ...offers.filter((o) => o.id !== created.id)];
      setOffers(next);
      writeOffersToStorage(next);
      broadcastOffersUpdated();

      setTitle("");
      setSubtitle("");
      setDurationHours("");
      setEndsAt("");
      setMsg(`"${created.title}" অফার কার্ড ডাটাবেসে সেভ ও সিঙ্ক হয়েছে।`);
      await loadOffersFromApi();
    } catch (err: any) {
      setMsg(
        `ডাটাবেসে অফার সেভ করা যায়নি (${err?.message || "Unknown error"})।`
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteOffer(offer: OfferCardItem) {
    try {
      const res = await fetch(`${API_BASE}/offers/${offer.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const reason = json?.message || json?.error || `HTTP ${res.status}`;
        throw new Error(reason);
      }

      const next = offers.filter((o) => o.id !== offer.id);
      setOffers(next);
      writeOffersToStorage(next);

      try {
        const deletedIds = readDeletedOfferIds();
        deletedIds.add(String(offer.id));
        localStorage.setItem(
          DELETED_OFFERS_KEY,
          JSON.stringify(Array.from(deletedIds))
        );
      } catch {
        // ignore
      }

      broadcastOffersUpdated();
      setMsg(`"${offer.title}" অফার কার্ড মুছে ফেলা হয়েছে।`);
    } catch (err: any) {
      setMsg(
        `ডাটাবেস থেকে অফার ডিলিট করা যায়নি (${err?.message || "Unknown error"})।`
      );
    }
  }

  const parsedPreviewPct = Number(discountPercent);
  const previewBadge =
    !Number.isNaN(parsedPreviewPct) &&
    parsedPreviewPct > 0 &&
    parsedPreviewPct <= 95
      ? `${parsedPreviewPct}% ছাড়`
      : "বিশেষ অফার";

  return (
    <AdminShell
      title="অফার কার্ড ম্যানেজমেন্ট"
      subtitle="ব্যানারের দুই পাশে বা মাঝখানের পপ-আপে মৌসুমি ও সারা বছরের অফার কার্ড পরিচালনা করুন"
    >
      <div className="space-y-5 sm:space-y-6">
        <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 p-4 sm:p-6 text-white shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <img
              src="/logo.png"
              alt="WafiRan"
              className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-contain bg-white/10 p-1 border border-amber-400/50 shadow-xs shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="min-w-0">
              <p className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                ✦ WafiRan Campaign Cards
              </p>
              <h1 className="mt-0.5 text-lg sm:text-2xl font-black tracking-tight">
                অফার কার্ড ও পপ-আপ ম্যানেজার
              </h1>
              <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                {PRESET_OCCASIONS.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setTitle(label)}
                    className="shrink-0 rounded-full border border-amber-400/40 bg-emerald-950/70 px-3 py-1 text-xs font-bold text-amber-200 hover:bg-amber-400 hover:text-emerald-950 transition cursor-pointer"
                  >
                    + {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Link
            href="/"
            className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 transition shrink-0 self-start sm:self-auto"
          >
            হোম পেজে দেখুন →
          </Link>
        </div>

        {msg && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-extrabold text-emerald-950 flex items-center justify-between gap-2">
            <span>{msg}</span>
            <button
              type="button"
              onClick={() => setMsg("")}
              className="font-black cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid gap-5 lg:gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <form
              onSubmit={handleAddOffer}
              className="rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md hover:border-amber-400/70 transition space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-emerald-950">
                  নতুন অফার কার্ড যুক্ত করুন
                </h2>
                <span className="rounded-full border border-amber-400/50 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black text-emerald-950 shrink-0">
                  ✦ DB Sync
                </span>
              </div>

              <input
                type="text"
                required
                placeholder="শিরোনাম (যেমন: Eid Mubarak)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
              />

              <div>
                <label className="block text-[11px] font-bold text-emerald-950 mb-1">
                  ডিসকাউন্ট শতাংশ (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={95}
                  placeholder="যেমন: 30"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  aria-label="ক্যাটাগরি নির্বাচন করুন"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-emerald-950 focus:outline-none focus:ring-2 focus:ring-amber-400"
                >
                  <option value="">সব ক্যাটাগরি (নির্দিষ্ট নয়)</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as OfferPosition)}
                  aria-label="অফার কার্ডের অবস্থান"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-emerald-950 focus:outline-none focus:ring-2 focus:ring-amber-400"
                >
                  <option value="LEFT">বাম পাশ (Banner Left)</option>
                  <option value="RIGHT">ডান পাশ (Banner Right)</option>
                  <option value="BOTH">উভয় পাশ (Banner Left & Right)</option>
                  <option value="POPUP">মাঝখানের পপ-আপ (Center Popup)</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-emerald-950 cursor-pointer py-0.5">
                <input
                  type="checkbox"
                  checked={isEvergreen}
                  onChange={(e) => setIsEvergreen(e.target.checked)}
                  className="h-4 w-4 accent-emerald-900 rounded"
                />
                সারা বছর চলবে (কোনো শেষ তারিখ নেই)
              </label>

              {!isEvergreen && (
                <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <div>
                    <label className="block text-[11px] font-bold text-emerald-950 mb-1">
                      কত ঘণ্টা চলবে (ঐচ্ছিক, যেমন: 10)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={720}
                      placeholder="যেমন: 10"
                      value={durationHours}
                      onChange={(e) => setDurationHours(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        কবে থেকে (তারিখ ও সময়)
                      </label>
                      <input
                        type="datetime-local"
                        value={startsAt}
                        onChange={(e) => setStartsAt(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        কবে পর্যন্ত (তারিখ ও সময়)
                      </label>
                      <input
                        type="datetime-local"
                        disabled={Boolean(Number(durationHours) > 0)}
                        value={endsAt}
                        onChange={(e) => setEndsAt(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              <textarea
                rows={2}
                placeholder="ছোট বিবরণ (ঐচ্ছিক)"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              />

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 py-3 text-sm font-black text-emerald-950 shadow-xs hover:brightness-105 disabled:opacity-60 transition cursor-pointer"
              >
                {saving ? "সেভ হচ্ছে..." : "অফার কার্ড সেভ করুন"}
              </button>
            </form>

            <div className="rounded-2xl border-2 border-red-500/30 bg-white p-4 shadow-sm ring-1 ring-amber-400/35 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex rounded-full bg-red-600 px-3 py-0.5 text-[11px] font-black text-white">
                  {previewBadge}
                </span>
                <span className="rounded-full bg-emerald-950 px-2.5 py-0.5 text-[10px] font-black text-amber-300">
                  {getPositionLabel(position)}
                </span>
              </div>
              <p className="text-base font-black text-emerald-950">
                ✦ {title.trim() || "Eid Mubarak"}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {subtitle.trim() ||
                  "ব্যানারের পাশে সাদা কার্ডে লাল ডিসকাউন্ট ব্যাজসহ প্রিভিউ।"}
              </p>
              {!isEvergreen && Number(durationHours) > 0 && (
                <p className="text-[11px] font-bold text-red-600">
                  ⏱ আর {Number(durationHours)} ঘণ্টা চলবে
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-emerald-950/15 bg-white p-4 sm:p-5 shadow-md hover:border-amber-400/70 transition space-y-3 h-fit">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-emerald-950">
                চলমান অফার কার্ড ({offers.length})
              </h2>
              <span className="rounded-full bg-emerald-950 px-3 py-0.5 text-[10px] font-black text-amber-300">
                WafiRan Live
              </span>
            </div>

            {offers.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                এখনো কোনো কাস্টম অফার কার্ড যোগ করা হয়নি।
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {offers.map((offer) => {
                  const countdown = nowTick
                    ? getOfferCountdown(offer, nowTick)
                    : null;
                  const catLabel = offer.categorySlug
                    ? categoryNameMap.get(offer.categorySlug) || offer.categorySlug
                    : "";

                  return (
                    <div
                      key={offer.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-extrabold text-emerald-950 flex flex-wrap items-center gap-1.5">
                          <span className="truncate">{offer.title}</span>
                          <span className="rounded bg-emerald-950 px-2 py-0.5 text-[10px] font-black text-amber-300">
                            {getPositionLabel(offer.position)}
                          </span>
                          {(offer.discountPercent || offer.badge) && (
                            <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-black text-white">
                              {offer.discountPercent
                                ? `${offer.discountPercent}% ছাড়`
                                : offer.badge}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {countdown?.banglaLabel ||
                            (offer.isEvergreen
                              ? "সারা বছর চালু"
                              : "সময় নির্ধারিত")}
                          {catLabel ? ` • ক্যাটাগরি: ${catLabel}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteOffer(offer)}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-extrabold text-red-700 hover:bg-red-100 transition cursor-pointer self-end sm:self-center shrink-0"
                      >
                        ডিলিট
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