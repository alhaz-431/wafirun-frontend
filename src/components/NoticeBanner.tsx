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
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1"
).replace(/\/+$/, "");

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

function resolveNoticeHref(rawHref?: string): string {
  const cleaned = String(rawHref || "").trim();
  if (!cleaned) return "/#products";
  const lower = cleaned.toLowerCase();
  if (
    lower === "products" ||
    lower === "/products" ||
    lower === "#products" ||
    lower === "/#products"
  ) {
    return "/#products";
  }
  return cleaned;
}

export default function NoticeBanner() {
  const [notices, setNotices] = useState<NoticeItem[]>([]);

  useEffect(() => {
    let cancelled = false;

    const syncFromStorage = () => {
      const list = readNoticesFromStorage().filter((n) => n && n.active);
      if (!cancelled) setNotices(list);
    };

    const fetchFromApi = async () => {
      try {
        const res = await fetch(`${API_BASE}/notices`, { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        const rows = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json?.notices)
          ? json.notices
          : Array.isArray(json)
          ? json
          : [];

        const mapped = rows
          .map(mapApiNotice)
          .filter((n: NoticeItem) => n.active);
        if (!cancelled) {
          setNotices(mapped);
          try {
            localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify(mapped));
          } catch {
            // ignore storage quota errors
          }
        }
      } catch {
        // ব্যাকএন্ডে এন্ডপয়েন্ট না থাকলে বা নেটওয়ার্ক ফল করলে localStorage দেখাবে
      }
    };

    syncFromStorage();
    fetchFromApi();

    window.addEventListener("storage", syncFromStorage);
    window.addEventListener("wafiran-notices-updated", fetchFromApi);

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(NOTICES_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event?.data === "updated") {
          syncFromStorage();
          fetchFromApi();
        }
      };
    }

    return () => {
      cancelled = true;
      window.removeEventListener("storage", syncFromStorage);
      window.removeEventListener("wafiran-notices-updated", fetchFromApi);
      bc?.close();
    };
  }, []);

  if (notices.length === 0) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-2.5 px-1">
      <style jsx>{`
        @keyframes noticeReveal {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.97);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes badgeGlow {
          0%,
          100% {
            box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.55);
            transform: scale(1);
          }
          50% {
            box-shadow: 0 0 0 7px rgba(220, 38, 38, 0);
            transform: scale(1.04);
          }
        }
        @keyframes noticeSheen {
          0% {
            transform: translateX(-140%) skewX(-18deg);
          }
          100% {
            transform: translateX(260%) skewX(-18deg);
          }
        }
        .notice-enter {
          animation: noticeReveal 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .notice-badge-live {
          animation: badgeGlow 2s ease-in-out infinite;
        }
        .notice-sheen {
          animation: noticeSheen 3.8s ease-in-out infinite;
        }
      `}</style>

      {notices.map((item) => {
        const tone =
          item.type === "warning"
            ? "border-amber-400/80 bg-gradient-to-r from-amber-50 via-white to-amber-50 text-emerald-950"
            : item.type === "offer"
            ? "border-amber-400/70 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 text-white"
            : "border-emerald-950/20 bg-gradient-to-r from-emerald-50/90 via-white to-emerald-50/90 text-emerald-950";

        const targetHref = resolveNoticeHref(item.ctaHref);

        return (
          <div
            key={item.id}
            role="status"
            className={`notice-enter relative overflow-hidden rounded-2xl border px-4 py-3.5 shadow-[0_10px_28px_-10px_rgba(6,78,59,0.22)] ${tone}`}
          >
            <span
              aria-hidden="true"
              className="notice-sheen pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-amber-300/20 to-transparent"
            />

            <div className="relative z-10 flex flex-col items-center justify-center text-center gap-1.5">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="notice-badge-live inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black tracking-wide text-white shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-200 animate-ping" />
                  বিজ্ঞপ্তি
                </span>
                <p className="text-xs sm:text-sm font-black tracking-tight">
                  {item.title}
                </p>
              </div>

              <p
                className={`max-w-2xl text-xs leading-relaxed ${
                  item.type === "offer"
                    ? "text-emerald-100/95"
                    : "text-slate-700"
                }`}
              >
                {item.message}
              </p>

              {item.ctaLabel && (
                <div className="pt-1">
                  <Link
                    href={targetHref}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-black text-emerald-950 hover:bg-amber-300 transition"
                  >
                    {item.ctaLabel} →
                  </Link>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}