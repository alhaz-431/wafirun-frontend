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

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const payload =
        mode === "login"
          ? { email: email.trim(), password }
          : {
              name: name.trim(),
              phone: phone.trim(),
              email: email.trim(),
              password,
            };

      const res =
        mode === "login"
          ? await api.login(payload)
          : await api.register(payload);

      const token =
        res?.data?.token || res?.data?.accessToken || res?.data?.data?.token;
      const loggedInUser = res?.data?.user || res?.data || null;

      if (token) {
        setToken(token);
      }

      if (typeof store?.refreshUser === "function") {
        await store.refreshUser();
      } else if (typeof store?.setUser === "function" && loggedInUser) {
        store.setUser(loggedInUser);
      }

      const role = String(loggedInUser?.role || "").toUpperCase();
      if (role === "ADMIN") {
        router.push("/admin");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch (err: any) {
      setError(
        err?.message ||
          (mode === "login"
            ? "লগইন করা যায়নি। ইমেইল ও পাসওয়ার্ড যাচাই করুন।"
            : "অ্যাকাউন্ট তৈরি করা যায়নি। তথ্য যাচাই করুন।")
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
              {mode === "login" ? "অ্যাকাউন্টে লগইন করুন" : "নতুন অ্যাকাউন্ট তৈরি করুন"}
            </h1>
            <p className="text-xs text-slate-500">
              Wafi Ran স্টোরে অর্ডার ও অ্যাকাউন্ট ম্যানেজ করতে তথ্য দিন
            </p>
          </div>

          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`rounded-lg py-2 transition ${
                mode === "login"
                  ? "bg-emerald-800 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              লগইন
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`rounded-lg py-2 transition ${
                mode === "register"
                  ? "bg-emerald-800 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              রেজিস্টার
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    আপনার নাম *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="সম্পূর্ণ নাম লিখুন"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ফোন নম্বর *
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
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ইমেইল ঠিকানা *
              </label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                পাসওয়ার্ড *
              </label>
              <input
                type="password"
                required
                minLength={6}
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
              {submitting
                ? "অপেক্ষা করুন..."
                : mode === "login"
                ? "লগইন করুন"
                : "অ্যাকাউন্ট তৈরি করুন"}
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