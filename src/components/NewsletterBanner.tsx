"use client";

import React, { useState } from "react";

const NEWSLETTER_STORAGE_KEY = "wafiran_newsletter_subscribers_v1";

export default function NewsletterBanner() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();

    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setStatus("error");
      setMessage("অনুগ্রহ করে সঠিক ইমেইল অ্যাড্রেস লিখুন।");
      return;
    }

    try {
      const raw = localStorage.getItem(NEWSLETTER_STORAGE_KEY);
      const prev: string[] = raw ? JSON.parse(raw) : [];
      if (!prev.includes(cleaned)) {
        localStorage.setItem(
          NEWSLETTER_STORAGE_KEY,
          JSON.stringify([cleaned, ...prev])
        );
      }
    } catch {
      // ignore storage errors
    }

    setStatus("success");
    setMessage("ধন্যবাদ! নতুন অফার ও আপডেটের জন্য সাবস্ক্রাইব হয়েছে।");
    setEmail("");
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border border-amber-400/65 bg-gradient-to-r from-[#041f18] via-emerald-900 to-[#041f18] px-4 py-3.5 sm:px-6 sm:py-4 text-white shadow-[0_14px_32px_-12px_rgba(2,44,34,0.75)]">
      {/* Subtle gold glow */}
      <div className="pointer-events-none absolute -left-10 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-amber-400/15 blur-2xl" />
      <div className="pointer-events-none absolute -right-10 top-1/2 h-28 w-28 -translate-y-1/2 rounded-full bg-amber-400/15 blur-2xl" />

      <div className="relative flex flex-col lg:flex-row items-center justify-between gap-4">
        {/* Left: Envelope + Bangla Copy */}
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/70 bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 text-lg font-black text-emerald-950 shadow">
            ✉
          </span>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-amber-300 leading-tight">
              Newsletter
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/90 truncate">
              নতুন অফার ও আপডেট পেতে সাবস্ক্রাইব করুন
            </p>
          </div>
        </div>

        {/* Center: Pill Email Input + Gold Subscribe Button */}
        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-xl items-center rounded-full border border-amber-400/70 bg-white p-1 shadow-md"
        >
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status !== "idle") {
                setStatus("idle");
                setMessage("");
              }
            }}
            placeholder="আপনার ইমেইল এড্রেস লিখুন..."
            aria-label="ইমেইল এড্রেস"
            className="min-w-0 flex-1 bg-transparent px-4 py-2 text-xs sm:text-sm text-emerald-950 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-5 sm:px-6 py-2 text-xs sm:text-sm font-black text-emerald-950 hover:brightness-105 transition cursor-pointer"
          >
            Subscribe
          </button>
        </form>

        {/* Right: Brand Tagline */}
        <div className="hidden xl:block shrink-0 text-right leading-tight">
          <p className="text-xl font-black italic text-amber-200">
            Shop Smart
          </p>
          <p className="text-xl font-black italic text-amber-300">
            Live Better.
          </p>
        </div>
      </div>

      {status !== "idle" && message && (
        <p
          className={`relative mt-2.5 text-center lg:text-left text-xs font-bold ${
            status === "success" ? "text-amber-300" : "text-red-300"
          }`}
        >
          {message}
        </p>
      )}
    </section>
  );
}