"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { api, setToken } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

export default function LoginPage() {
  const router = useRouter();
  const store = useStore() as any;

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border bg-white p-6 shadow-xs space-y-5">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-extrabold text-emerald-950">
              লগইন করুন
            </h1>
            <p className="text-xs text-slate-500">
              ফোন নম্বর ও পাসওয়ার্ড দিয়ে লগইন করুন
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ফোন নম্বর
              </label>
              <input
                type="tel"
                required
                placeholder="017XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                পাসওয়ার্ড
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
            >
              {submitting ? "অপেক্ষা করুন..." : "লগইন করুন"}
            </button>
          </form>

          <div className="border-t pt-3 text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              ← হোম পেজে ফিরুন
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}