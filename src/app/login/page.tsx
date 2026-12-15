"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, setToken } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

export default function LoginPage() {
  const router = useRouter();
  const store = useStore() as any;

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res: any = await api.login({
        phone: phone.trim(),
        password,
      });

      const payload: any = res?.data ?? res;

      const token: string | undefined =
        payload?.token ||
        payload?.accessToken ||
        payload?.data?.token ||
        payload?.data?.accessToken ||
        res?.token;

      if (token) {
        setToken(token);
      }

      let loggedInUser: any =
        payload?.user ||
        payload?.data?.user ||
        (payload?.role ? payload : null);

      if (typeof store?.refreshUser === "function") {
        const refreshed = await store.refreshUser();
        if (refreshed) {
          loggedInUser = refreshed;
        }
      } else if (typeof store?.setUser === "function" && loggedInUser) {
        store.setUser(loggedInUser);
      }

      const role = String(loggedInUser?.role || "").toUpperCase();
      router.push(role === "ADMIN" ? "/admin" : "/");
      router.refresh();
    } catch (err: any) {
      setError(
        err?.message || "লগইন ব্যর্থ হয়েছে। ফোন নম্বর ও পাসওয়ার্ড যাচাই করুন।"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-gradient-to-b from-emerald-950/[0.05] via-slate-50 to-amber-50/40 px-3 sm:px-6 py-6 sm:py-12 flex items-center justify-center">
      <main className="w-full max-w-md">
        <div className="overflow-hidden rounded-3xl border border-amber-400/40 bg-white shadow-lg">
          {/* Emerald & Gold Header */}
          <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 px-5 py-6 sm:px-7 sm:py-7 text-center text-white border-b border-amber-400/30">
            <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-2xl border border-amber-400/45 bg-emerald-950/75 px-3 py-2 shadow-xs">
              <img
                src="/logo.png"
                alt="WafiRan"
                className="h-7 w-7 rounded-lg object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = "none";
                }}
              />
              <span className="text-xs font-extrabold tracking-wide text-amber-300">
                WafiRan • Mymensingh
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              অ্যাকাউন্টে লগইন করুন
            </h1>
            <p className="mt-1 text-xs text-emerald-100/85">
              অ্যাডমিন প্যানেল বা অ্যাকাউন্টে প্রবেশ করতে তথ্য দিন
            </p>
          </div>

          {/* Form Body */}
          <div className="p-5 sm:p-7 space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-emerald-950 mb-1.5">
                  ফোন নম্বর
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  placeholder="017XXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-emerald-950 mb-1.5">
                  পাসওয়ার্ড
                </label>
                <div className="relative flex items-center">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-3.5 pr-12 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-emerald-800 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 rounded-lg px-2 py-1 text-[11px] font-extrabold text-emerald-900 hover:bg-amber-100 transition"
                  >
                    {showPassword ? "লুকান" : "দেখুন"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 py-3 text-sm font-black text-emerald-950 shadow-sm hover:brightness-105 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition"
              >
                {submitting ? "লগইন হচ্ছে..." : "লগইন করুন"}
              </button>
            </form>

            <div className="border-t border-slate-100 pt-4 text-center">
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-xl border border-emerald-900/15 bg-emerald-50/70 px-4 py-2 text-xs font-extrabold text-emerald-950 hover:bg-emerald-100 transition"
              >
                ← হোম পেজে ফিরুন
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}