"use client";

import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

// এখানে আপনার আসল ফোন ও WhatsApp নম্বর বসান (880 দিয়ে শুরু)
const WHATSAPP_NUMBER = "8801700000000";
const DISPLAY_PHONE = "+880 1700-000000";

function getSmartReply(query: string, productsInfo: string): string {
  const q = query.toLowerCase().trim();

  if (
    q.includes("delivery") ||
    q.includes("delivary") ||
    q.includes("charge") ||
    q.includes("ডেলিভারি") ||
    q.includes("চার্জ") ||
    q.includes("koto")
  ) {
    return (
      `আমাদের ডেলিভারি চার্জ:\n` +
      `• ঢাকার ভেতরে: ৳60\n` +
      `• ঢাকার বাইরে: ৳120\n` +
      `• সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা রয়েছে।\n` +
      `সরাসরি কথা বলতে কল বা WhatsApp করুন: ${DISPLAY_PHONE}`
    );
  }

  if (
    q.includes("order") ||
    q.includes("ordar") ||
    q.includes("kivabe") ||
    q.includes("kinbo") ||
    q.includes("অর্ডার") ||
    q.includes("কিনব") ||
    q.includes("কিভাবে")
  ) {
    return (
      `অর্ডার করার নিয়ম:\n` +
      `১. পছন্দের প্রোডাক্টে গিয়ে সাইজ ও পরিমাণ নির্বাচন করুন।\n` +
      `২. "Add to Cart" / "ব্যাগে যোগ করুন" বা "এখনই অর্ডার করুন" চাপুন।\n` +
      `৩. চেকআউটে আপনার নাম, মোবাইল নম্বর ও পূর্ণ ঠিকানা দিন।\n` +
      `কোনো সাহায্যে প্রয়োজন হলে কল বা WhatsApp করুন: ${DISPLAY_PHONE}`
    );
  }

  if (
    q.includes("number") ||
    q.includes("contact") ||
    q.includes("whatsapp") ||
    q.includes("phone") ||
    q.includes("নম্বর") ||
    q.includes("যোগাযোগ") ||
    q.includes("কল")
  ) {
    return (
      `আমাদের সাথে যোগাযোগ করুন:\n` +
      `• ফোন / WhatsApp: ${DISPLAY_PHONE}\n` +
      `• অথবা নিচের WhatsApp / Messenger বাটনে ক্লিক করে সরাসরি কথা বলতে পারেন।`
    );
  }

  if (
    q.includes("product") ||
    q.includes("price") ||
    q.includes("stock") ||
    q.includes("t-shirt") ||
    q.includes("tshirt") ||
    q.includes("পণ্য") ||
    q.includes("দাম") ||
    q.includes("স্টক")
  ) {
    return (
      `বর্তমান পণ্য ও স্টকের তথ্য:\n` +
      `${productsInfo || "আমাদের কালেকশনে থাকা প্রোডাক্টগুলো হোম পেজে দেখুন।"}\n` +
      `নির্দিষ্ট কোনো প্রোডাক্ট বা সাইজ সম্পর্কে জানতে কল/WhatsApp করুন: ${DISPLAY_PHONE}`
    );
  }

  return (
    `Wafi Ran সাপোর্টে স্বাগতম! আপনার প্রশ্নটি আমরা পেয়েছি।\n` +
    (productsInfo ? `আমাদের পণ্যসমূহ: ${productsInfo}\n` : "") +
    `ডেলিভারি চার্জ: ঢাকা ৳60 ও ঢাকার বাইরে ৳120 (ক্যাশ অন ডেলিভারি)।\n` +
    `বিস্তারিত সাহায্যের জন্য কল বা WhatsApp করুন: ${DISPLAY_PHONE}`
  );
}

export default function FloatingSupport() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [productsInfo, setProductsInfo] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: `আসসালামু আলাইকুম! Wafi Ran সাপোর্টে আপনাকে স্বাগতম। প্রোডাক্ট, সাইজ, ডেলিভারি বা অর্ডার নিয়ে বাংলা, ইংরেজি বা বাংলিশে প্রশ্ন করুন। কল / WhatsApp: ${DISPLAY_PHONE}`,
    },
  ]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  useEffect(() => {
    let active = true;
    api
      .getProducts()
      .then((res: any) => {
        if (!active) return;
        const list = Array.isArray(res?.data?.products)
          ? res.data.products
          : Array.isArray(res?.data)
          ? res.data
          : [];
        const info = list
          .slice(0, 6)
          .map((p: any) => {
            const name = p?.title || p?.name || "Product";
            const price = p?.discountPrice ?? p?.price ?? "";
            const stock =
              typeof p?.stock === "number" ? `Stock: ${p.stock}` : "";
            return `${name}${price ? ` — ৳${price}` : ""}${
              stock ? ` (${stock})` : ""
            }`;
          })
          .join(", ");
        setProductsInfo(info);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = { role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/support-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          productsInfo,
          supportPhone: DISPLAY_PHONE,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.reply) {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", text: String(data.reply) },
          ]);
          return;
        }
      }

      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: getSmartReply(trimmed, productsInfo) },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: getSmartReply(trimmed, productsInfo) },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-20 right-4 md:bottom-5 md:right-5 z-50">
      {open && (
        <div className="mb-3 w-80 sm:w-96 rounded-2xl border border-amber-400/35 bg-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between bg-emerald-950 px-4 py-3 text-white border-b border-amber-400/25">
            <div>
              <p className="text-sm font-black text-amber-300">
                Wafi Ran AI Support
              </p>
              <p className="text-[11px] text-emerald-100">
                কল / WhatsApp: {DISPLAY_PHONE}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-0.5 text-sm font-bold text-emerald-100 hover:bg-emerald-900"
            >
              ✕
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto p-3 space-y-2.5 bg-slate-50 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`whitespace-pre-line rounded-xl px-3 py-2 leading-relaxed ${
                  m.role === "user"
                    ? "ml-8 bg-emerald-950 text-white font-medium"
                    : "mr-6 bg-white border border-emerald-950/10 text-slate-800 shadow-2xs"
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="mr-8 rounded-xl bg-white border border-emerald-950/10 px-3 py-2 text-emerald-900 font-semibold">
                লিখছে...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-amber-300/60 bg-amber-50/90 px-3 py-2 text-[11px]">
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              className="font-extrabold text-emerald-950 hover:underline"
            >
              WhatsApp: {DISPLAY_PHONE}
            </a>
            <a
              href="https://www.facebook.com/wafiran"
              target="_blank"
              rel="noreferrer"
              className="font-extrabold text-emerald-800 hover:underline"
            >
              Messenger / Page
            </a>
          </div>

          <form
            onSubmit={handleSend}
            className="flex gap-1.5 border-t bg-white p-2.5"
          >
            <input
              type="text"
              placeholder="আপনার প্রশ্ন লিখুন..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-emerald-950 px-3.5 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-emerald-900 disabled:opacity-60 transition"
            >
              পাঠান
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="ml-auto flex items-center gap-2 rounded-full bg-emerald-950 border border-amber-400/45 px-3.5 py-2.5 text-xs font-extrabold text-amber-300 shadow-lg hover:bg-emerald-900 transition"
      >
        <span>💬</span>
        <span className="text-white">{open ? "বন্ধ করুন" : "সাপোর্ট"}</span>
      </button>
    </div>
  );
}