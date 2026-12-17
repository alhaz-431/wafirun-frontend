"use client";

import React, { useState } from "react";

export default function FiveFingerOrderSection() {
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      aria-label="৫ আঙুলে অর্ডার নিয়ম"
      className="mt-3 rounded-2xl border border-amber-400/50 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-950 p-3 sm:p-4 text-white shadow-md"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-amber-400/60 bg-[#eef3ee]">
            <img
              src="/order-guide.png"
              alt="৫ আঙুলে নিয়ম"
              className="h-full w-full object-cover object-top"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/logo.png";
              }}
            />
          </div>
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-amber-400/20 border border-amber-400/50 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
              সহজে অর্ডার করুন
            </span>
            <h3 className="mt-0.5 truncate text-sm sm:text-base font-black text-white">
              ৫ আঙুলে নিয়ম
            </h3>
            <p className="truncate text-[11px] text-emerald-100/85">
              পণ্য বাছুন • সাইজ নিন • কার্ডে দিন • ঠিকানা • অর্ডার
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="shrink-0 rounded-xl bg-amber-400 px-3 py-2 text-[11px] sm:text-xs font-black text-emerald-950 shadow transition hover:bg-amber-300 active:scale-95 cursor-pointer"
        >
          {expanded ? "লুকান" : "দেখুন"}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 overflow-hidden rounded-xl border border-amber-400/40 bg-[#eef3ee] p-2">
          <img
            src="/order-guide.png"
            alt="৫ আঙুলে নিয়ম — সহজে অর্ডার করুন"
            className="mx-auto h-auto max-h-[460px] w-full rounded-lg object-contain"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/logo.png";
            }}
          />
        </div>
      )}
    </section>
  );
}