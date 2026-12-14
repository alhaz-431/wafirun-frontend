"use client";

import React, { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { api, getToken } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

export default function AdminSecurityPage() {
  const apiAny = api as any;
  const store = useStore() as any;

  const [adminProfile, setAdminProfile] = useState<any>(store?.user || null);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    if (store?.user) {
      setAdminProfile(store.user);
      return;
    }

    async function loadMe() {
      try {
        const token = getToken();
        if (!token) return;
        const baseUrl =
          process.env.NEXT_PUBLIC_API_URL ||
          "https://wafiranbackend-1.onrender.com/api/v1";

        if (typeof apiAny.getMe === "function") {
          const res = await apiAny.getMe(token);
          const u = res?.data?.user || res?.data || res || null;
          if (u) setAdminProfile(u);
        } else {
          const res = await fetch(`${baseUrl}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const json = await res.json();
            const u = json?.data?.user || json?.data || json || null;
            if (u) setAdminProfile(u);
          }
        }
      } catch {
        // ignore profile lookup error
      }
    }

    loadMe();
  }, [store?.user]);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    if (newPassword.length < 6) {
      setMsg({
        type: "err",
        text: "নতুন পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMsg({
        type: "err",
        text: "নতুন পাসওয়ার্ড এবং কনফার্ম পাসওয়ার্ড মেলেনি।",
      });
      return;
    }

    setSubmitting(true);
    try {
      const token = getToken();
      const baseUrl =
        process.env.NEXT_PUBLIC_API_URL ||
        "https://wafiranbackend-1.onrender.com/api/v1";

      const payload = {
        oldPassword,
        newPassword,
      };

      if (typeof apiAny.changePassword === "function") {
        await apiAny.changePassword(payload, token);
      } else {
        const res = await fetch(`${baseUrl}/auth/change-password`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি।"
          );
        }
      }

      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMsg({
        type: "ok",
        text: "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।",
      });
    } catch (err: any) {
      setMsg({
        type: "err",
        text: err?.message || "পাসওয়ার্ড পরিবর্তনে সমস্যা হয়েছে।",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminShell
      title="পাসওয়ার্ড পরিবর্তন"
      subtitle="অ্যাডমিন অ্যাকাউন্টের পাসওয়ার্ড আপডেট ও নিরাপত্তা ব্যবস্থাপনা"
    >
      {msg && (
        <div
          className={`mb-4 max-w-lg rounded-xl border p-3 text-xs font-bold ${
            msg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="max-w-lg space-y-5">
        <div className="rounded-2xl border bg-white p-4 shadow-2xs text-xs text-slate-600 space-y-1">
          <p className="font-bold text-slate-800">বর্তমান অ্যাডমিন অ্যাকাউন্ট</p>
          <p>নাম: {adminProfile?.name || "Admin"}</p>
          <p>ফোন নম্বর: {adminProfile?.phone || "যাচাইকৃত অ্যাডমিন"}</p>
          <p>রোল: {adminProfile?.role || "ADMIN"}</p>
        </div>

        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border bg-white p-5 shadow-2xs space-y-4"
        >
          <h2 className="text-base font-extrabold text-emerald-950">
            নতুন পাসওয়ার্ড সেট করুন
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              বর্তমান পাসওয়ার্ড *
            </label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              নতুন পাসওয়ার্ড *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              নতুন পাসওয়ার্ড নিশ্চিত করুন *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:bg-slate-300 transition"
          >
            {submitting ? "আপডেট হচ্ছে..." : "পাসওয়ার্ড আপডেট করুন"}
          </button>
        </form>
      </div>
    </AdminShell>
  );
}