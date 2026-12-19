"use client";

import React, { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [hint, setHint] = useState<string>("");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (standalone) {
      setIsInstalled(true);
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setHint("");
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setInstalling(false);
      setHint("অ্যাপটি হোম স্ক্রিনে যুক্ত হয়ে গেছে!");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function handleInstallClick() {
    if (isInstalled) {
      setHint("অ্যাপটি ইতিমধ্যে ইনস্টল করা আছে।");
      return;
    }

    if (!deferredPrompt) {
      setHint(
        "ইনস্টল প্রম্পট এখনো তৈরি হয়নি—ব্রাউজার মেনু (⋮) থেকে 'Install app' চাপুন।"
      );
      return;
    }

    try {
      setInstalling(true);
      setHint("ইনস্টল উইন্ডো খুলছে...");
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsInstalled(true);
        setHint("হোম স্ক্রিনে অ্যাপ যুক্ত হচ্ছে...");
      } else {
        setHint("ইনস্টল বাতিল করা হয়েছে।");
      }
    } catch {
      setHint("ইনস্টল শুরু করা যায়নি, আবার চেষ্টা করুন।");
    } finally {
      setInstalling(false);
      setDeferredPrompt(null);
    }
  }

  return (
    <div className="flex flex-col items-center sm:items-end gap-1">
      <button
        type="button"
        onClick={handleInstallClick}
        disabled={installing}
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-emerald-950 hover:bg-amber-300 disabled:opacity-60 transition cursor-pointer"
      >
        <span>📲</span>
        <span>
          {isInstalled
            ? "App Ready"
            : installing
            ? "Installing..."
            : "Install App"}
        </span>
      </button>
      {hint && (
        <span className="text-[10px] text-amber-200/90 text-center sm:text-right">
          {hint}
        </span>
      )}
    </div>
  );
}