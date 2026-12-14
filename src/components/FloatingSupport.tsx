"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export default function FloatingSupport() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "আসসালামু আলাইকুম! Wafi Ran সাপোর্টে আপনাকে স্বাগতম। পণ্য, ডেলিভারি বা অর্ডার নিয়ে কিছু জানতে চাইলে লিখুন।",
    },
  ]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = { role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.aiChat({ message: trimmed });
      const reply =
        res.data?.reply ||
        res.data?.message ||
        res.message ||
        "ধন্যবাদ! আমাদের সাপোর্ট টিম শীঘ্রই যোগাযোগ করবে।";
      setMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: err.message || "দুঃখিত, এই মুহূর্তে রিপ্লাই দেওয়া যাচ্ছে না।",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-80 sm:w-96 rounded-2xl border bg-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between bg-emerald-900 px-4 py-3 text-white">
            <div>
              <p className="text-sm font-bold">Wafi Ran AI Support</p>
              <p className="text-[11px] text-emerald-200">সরাসরি সাহায্য নিন</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="rounded px-2 py-0.5 text-sm hover:bg-emerald-800"
            >
              ✕
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto p-3 space-y-2.5 bg-slate-50 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl px-3 py-2 leading-relaxed ${
                  m.role === "user"
                    ? "ml-8 bg-emerald-800 text-white"
                    : "mr-8 bg-white border text-slate-800"
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="mr-8 rounded-xl bg-white border px-3 py-2 text-slate-500">
                লিখছে...
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t bg-emerald-50/70 px-3 py-1.5 text-[11px]">
            <a
              href="https://wa.me/8801700000000"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-emerald-800 hover:underline"
            >
              WhatsApp
            </a>
            <a
              href="https://www.facebook.com/wafiran"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-blue-700 hover:underline"
            >
              Messenger / Page
            </a>
          </div>

          <form onSubmit={handleSend} className="flex gap-1.5 border-t bg-white p-2.5">
            <input
              type="text"
              placeholder="আপনার প্রশ্ন লিখুন..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 rounded-lg border px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              পাঠান
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((prev) => !prev)}
        className="ml-auto flex items-center gap-2 rounded-full bg-emerald-800 px-4 py-3 text-xs font-bold text-white shadow-lg hover:bg-emerald-900"
      >
        <span>💬</span>
        <span>{open ? "বন্ধ করুন" : "সাপোর্ট"}</span>
      </button>
    </div>
  );
}