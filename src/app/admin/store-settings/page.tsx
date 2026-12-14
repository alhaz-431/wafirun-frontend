"use client";

import React, { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { getToken } from "@/lib/api";

export interface StoreVisualConfig {
  storeName: string;
  logoUrl: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerImage: string;
  marqueeText: string;
  footerAbout: string;
  footerPhone: string;
  footerEmail: string;
  footerAddress: string;
  footerCopyright: string;
}

export const DEFAULT_STORE_CONFIG: StoreVisualConfig = {
  storeName: "Wafi Ran",
  logoUrl: "",
  bannerTitle: "নতুন কালেকশন এখন স্টোরে",
  bannerSubtitle: "সেরা মানের পণ্য, দ্রুত ডেলিভারি ও সহজ ক্যাশ অন ডেলিভারি",
  bannerImage: "",
  marqueeText: "সারাদেশে দ্রুত ডেলিভারি • সহজ ক্যাশ অন ডেলিভারি • Wafi Ran",
  footerAbout:
    "Wafi Ran-এ পাচ্ছেন মানসম্মত পণ্য, বিশ্বস্ত সেবা এবং দ্রুত হোম ডেলিভারি সুবিধা।",
  footerPhone: "017XXXXXXXX",
  footerEmail: "support@wafiran.com",
  footerAddress: "ঢাকা, বাংলাদেশ",
  footerCopyright: "© Wafi Ran. সর্বস্বত্ব সংরক্ষিত।",
};

function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    "https://wafiranbackend-1.onrender.com/api/v1"
  ).replace(/\/+$/, "");
}

function extractSettingsPayload(raw: any): Partial<StoreVisualConfig> | null {
  if (!raw || typeof raw !== "object") return null;
  if (raw.data?.settings && typeof raw.data.settings === "object") {
    return raw.data.settings;
  }
  if (raw.data && typeof raw.data === "object" && !Array.isArray(raw.data)) {
    return raw.data;
  }
  if (raw.settings && typeof raw.settings === "object") {
    return raw.settings;
  }
  return null;
}

export default function AdminStoreSettingsPage() {
  const [config, setConfig] = useState<StoreVisualConfig>(DEFAULT_STORE_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      setLoading(true);
      try {
        const res = await fetch(`${getApiBaseUrl()}/settings`, {
          method: "GET",
          cache: "no-store",
        });

        if (res.ok) {
          const json = await res.json();
          const extracted = extractSettingsPayload(json);
          if (active && extracted) {
            setConfig({
              ...DEFAULT_STORE_CONFIG,
              ...extracted,
            });
          }
        }
      } catch (err) {
        console.error("Failed to load settings from API:", err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSettings();

    return () => {
      active = false;
    };
  }, []);

  function updateField<K extends keyof StoreVisualConfig>(
    key: K,
    value: StoreVisualConfig[K]
  ) {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }

  async function saveToBackend(nextConfig: StoreVisualConfig, successText: string) {
    setSaving(true);
    setMsg(null);

    try {
      const token = getToken();
      if (!token) {
        throw new Error("অ্যাডমিন টোকেন পাওয়া যায়নি। আবার লগইন করুন।");
      }

      const res = await fetch(`${getApiBaseUrl()}/settings`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(nextConfig),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data?.message || "সেটিংস ডাটাবেসে আপডেট করা যায়নি।"
        );
      }

      const updatedPayload = extractSettingsPayload(data);
      const merged = {
        ...nextConfig,
        ...(updatedPayload || {}),
      };

      setConfig(merged);
      window.dispatchEvent(new Event("wafiran-store-config-updated"));
      setMsg({ type: "ok", text: successText });
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "সেটিংস সেভ করতে সমস্যা হয়েছে।",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await saveToBackend(
      config,
      "লোগো, ব্যানার ও ফুটার ডাটাবেসে সেভ হয়েছে—সব ভিজিটর এখন এটি দেখতে পাবেন।"
    );
  }

  async function handleResetDefaults() {
    setConfig(DEFAULT_STORE_CONFIG);
    await saveToBackend(
      DEFAULT_STORE_CONFIG,
      "ডিফল্ট সেটিংস ডাটাবেসে পুনরায় সেট করা হয়েছে।"
    );
  }

  return (
    <AdminShell
      title="লোগো, ব্যানার ও ফুটার সেটিংস"
      subtitle="ডাটাবেস থেকে লোগো, ব্যানার, মার্কি এবং ফুটার পরিচালনা করুন"
    >
      {msg && (
        <div
          className={`mb-4 max-w-4xl rounded-xl border p-3 text-xs font-bold ${
            msg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg.text}
        </div>
      )}

      {loading ? (
        <div className="max-w-4xl rounded-2xl border bg-white p-6 text-xs text-slate-500">
          সার্ভার থেকে স্টোর সেটিংস লোড হচ্ছে...
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="max-w-4xl rounded-2xl border bg-white p-5 shadow-2xs space-y-6"
        >
          {/* 1. Logo & Brand */}
          <section className="space-y-3.5">
            <h2 className="text-base font-extrabold text-emerald-950">
              ১. লোগো ও ব্র্যান্ড তথ্য
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  স্টোরের নাম
                </label>
                <input
                  type="text"
                  value={config.storeName}
                  onChange={(e) => updateField("storeName", e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  লোগো ছবির URL
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={config.logoUrl}
                  onChange={(e) => updateField("logoUrl", e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {config.logoUrl.trim() && (
              <div className="flex items-center gap-3 rounded-xl border bg-slate-50 p-3">
                <img
                  src={config.logoUrl}
                  alt="Logo Preview"
                  className="h-10 w-auto max-w-[140px] object-contain"
                />
                <span className="text-xs font-semibold text-slate-600">
                  লোগো প্রিভিউ
                </span>
              </div>
            )}
          </section>

          {/* 2. Banner & Marquee */}
          <section className="border-t pt-5 space-y-3.5">
            <h2 className="text-base font-extrabold text-emerald-950">
              ২. ব্যানার ও নোটিস বার
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ব্যানার শিরোনাম
                </label>
                <input
                  type="text"
                  value={config.bannerTitle}
                  onChange={(e) => updateField("bannerTitle", e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ব্যানার ছবির URL
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={config.bannerImage}
                  onChange={(e) => updateField("bannerImage", e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ব্যানার সাবটাইটেল
              </label>
              <input
                type="text"
                value={config.bannerSubtitle}
                onChange={(e) => updateField("bannerSubtitle", e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                মার্কি / চলমান নোটিস লেখা
              </label>
              <input
                type="text"
                value={config.marqueeText}
                onChange={(e) => updateField("marqueeText", e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {config.bannerImage.trim() && (
              <div className="rounded-xl border bg-slate-50 p-3 space-y-1.5">
                <p className="text-xs font-semibold text-slate-600">
                  ব্যানার ছবির প্রিভিউ:
                </p>
                <img
                  src={config.bannerImage}
                  alt="Banner Preview"
                  className="h-32 w-full rounded-lg object-cover border"
                />
              </div>
            )}
          </section>

          {/* 3. Footer */}
          <section className="border-t pt-5 space-y-3.5">
            <h2 className="text-base font-extrabold text-emerald-950">
              ৩. ফুটার সেকশন
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ফুটার সংক্ষিপ্ত পরিচিতি
              </label>
              <textarea
                rows={2}
                value={config.footerAbout}
                onChange={(e) => updateField("footerAbout", e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ফুটার ফোন নম্বর
                </label>
                <input
                  type="text"
                  value={config.footerPhone}
                  onChange={(e) => updateField("footerPhone", e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ফুটার ইমেইল
                </label>
                <input
                  type="email"
                  value={config.footerEmail}
                  onChange={(e) => updateField("footerEmail", e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ফুটার ঠিকানা
              </label>
              <input
                type="text"
                value={config.footerAddress}
                onChange={(e) => updateField("footerAddress", e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                কপিরাইট লাইন
              </label>
              <input
                type="text"
                value={config.footerCopyright}
                onChange={(e) => updateField("footerCopyright", e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </section>

          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-emerald-800 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:bg-slate-300 transition"
            >
              {saving ? "ডাটাবেসে সেভ হচ্ছে..." : "সব পরিবর্তন সেভ করুন"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleResetDefaults}
              className="rounded-xl border px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
            >
              ডিফল্ট রিসেট করুন
            </button>
          </div>
        </form>
      )}
    </AdminShell>
  );
}