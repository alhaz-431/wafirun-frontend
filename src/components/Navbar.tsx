"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";

interface NavbarProps {
  onSearch?: (query: string) => void;
}

export default function Navbar({ onSearch }: NavbarProps) {
  const { user, cartCount, login, register, logout } = useStore();
  const [query, setQuery] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (onSearch) {
      onSearch(query.trim());
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(name, phone, password);
      } else {
        await login(phone, password);
      }
      setAuthOpen(false);
      setName("");
      setPhone("");
      setPassword("");
    } catch (err: any) {
      setError(err.message || "লগইন ব্যর্থ হয়েছে");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <Link
          href="/"
          className="flex items-center gap-2 font-extrabold text-lg text-emerald-900"
        >
          <img
            src="/logo.png"
            alt="Wafi Ran"
            className="h-9 w-9 rounded-lg object-contain border"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          <span>Wafi Ran</span>
        </Link>

        {onSearch && (
          <form
            onSubmit={handleSearchSubmit}
            className="hidden sm:flex flex-1 max-w-md gap-1"
          >
            <input
              type="text"
              placeholder="পণ্য খুঁজুন..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                onSearch(e.target.value);
              }}
              className="w-full rounded-lg border px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </form>
        )}

        <div className="flex items-center gap-2 sm:gap-3">
          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200"
            >
              অ্যাডমিন
            </Link>
          )}

          <Link
            href="/checkout"
            className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-900"
          >
            ব্যাগ ({cartCount})
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden md:inline text-xs font-semibold text-slate-700">
                {user.name}
              </span>
              <button
                onClick={logout}
                className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                লগআউট
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setError("");
                setAuthOpen(true);
              }}
              className="rounded-lg border border-emerald-800 px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-50"
            >
              লগইন
            </button>
          )}
        </div>
      </div>

      {authOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {isRegister ? "নতুন অ্যাকাউন্ট তৈরি করুন" : "অ্যাকাউন্টে লগইন করুন"}
              </h2>
              <button
                onClick={() => setAuthOpen(false)}
                className="text-sm text-slate-500 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {isRegister && (
                <input
                  type="text"
                  required
                  placeholder="আপনার নাম"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              )}
              <input
                type="text"
                required
                placeholder="ফোন নম্বর (যেমন 017XXXXXXXX)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="password"
                required
                placeholder="পাসওয়ার্ড"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-emerald-800 py-2 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
              >
                {submitting
                  ? "অপেক্ষা করুন..."
                  : isRegister
                  ? "রেজিস্টার করুন"
                  : "লগইন করুন"}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="mt-4 w-full text-center text-xs text-emerald-800 hover:underline"
            >
              {isRegister
                ? "আগে থেকেই অ্যাকাউন্ট আছে? লগইন করুন"
                : "নতুন ইউজার? অ্যাকাউন্ট তৈরি করুন"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}