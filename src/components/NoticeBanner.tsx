"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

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

const NOTICES_STORAGE_KEY = "wafiran_notices_v1";
const NOTICES_CHANNEL_NAME = "wafiran_notices_sync";

function readNoticesFromStorage(): NoticeItem[] {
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

export default function NoticeBanner() {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  useEffect(() => {
    const syncNotices = () => {
      const list = readNoticesFromStorage().filter((n) => n && n.active);
      setNotices(list);
    };

    syncNotices();

    window.addEventListener("storage", syncNotices);
    window.addEventListener("wafiran-notices-updated", syncNotices);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(NOTICES_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event?.data === "updated") syncNotices();
      };
    }

    return () => {
      window.removeEventListener("storage", syncNotices);
      window.removeEventListener("wafiran-notices-updated", syncNotices);
      bc?.close();
    };
  }, []);

  const visibleNotices = notices.filter((n) => !dismissedIds.includes(n.id));
  if (visibleNotices.length === 0) return null;

  return (
    <div className="space-y-2">
      {visibleNotices.map((item) => {
        const tone =
          item.type === "warning"
            ? "border-amber-500 bg-amber-50 text-emerald-950"
            : item.type === "offer"
            ? "border-amber-400/70 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 text-white"
            : "border-emerald-950/20 bg-emerald-50/80 text-emerald-950";

        return (
          <div
            key={item.id}
            role="status"
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border px-4 py-3 shadow-sm ${tone}`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black text-emerald-950 shrink-0">
                  বিজ্ঞপ্তি
                </span>
                <p className="text-xs sm:text-sm font-black truncate">
                  {item.title}
                </p>
              </div>
              <p
                className={`mt-0.5 text-xs ${
                  item.type === "offer" ? "text-emerald-100/90" : "text-slate-700"
                }`}
              >
                {item.message}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {item.ctaLabel && item.ctaHref && (
                <Link
                  href={item.ctaHref}
                  className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
                >
                  {item.ctaLabel} →
                </Link>
              )}
              <button
                type="button"
                aria-label="বিজ্ঞপ্তি বন্ধ করুন"
                onClick={() => setDismissedIds((prev) => [...prev, item.id])}
                className="rounded-lg border border-current/20 px-2 py-1 text-xs font-bold opacity-80 hover:opacity-100 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}