"use client";

import React, { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface BrowserInfo {
  isInApp: boolean;
  appName: "Messenger" | "Facebook" | "Instagram" | "WhatsApp" | "In-App";
  isAndroid: boolean;
  isIos: boolean;
}

function detectBrowser(): BrowserInfo {
  if (typeof navigator === "undefined") {
    return { isInApp: false, appName: "In-App", isAndroid: false, isIos: false };
  }

  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isIos = /iPhone|iPad|iPod/i.test(ua);

  let appName: BrowserInfo["appName"] = "In-App";
  if (/Messenger|FBAN\/Messenger|FB_IAB\/MESSENGER/i.test(ua)) {
    appName = "Messenger";
  } else if (/WhatsApp/i.test(ua)) {
    appName = "WhatsApp";
  } else if (/Instagram/i.test(ua)) {
    appName = "Instagram";
  } else if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) {
    appName = "Facebook";
  }

  const isInApp =
    /FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|WhatsApp|Line|wv/i.test(ua);

  return { isInApp, appName, isAndroid, isIos };
}

function getExternalUrl(): string {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  url.searchParams.set("pwa_external", "1");
  return url.toString();
}

export default function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [hint, setHint] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [browser, setBrowser] = useState<BrowserInfo>({
    isInApp: false,
    appName: "In-App",
    isAndroid: false,
    isIos: false,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const info = detectBrowser();
    setBrowser(info);

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (standalone) {
      setIsInstalled(true);
      return;
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setHint("");
      setShowModal(false);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setInstalling(false);
      setShowModal(false);
      setHint("অ্যাপটি হোম স্ক্রিনে যুক্ত হয়ে গেছে!");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  async function copyLink() {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function openChromeAndroid() {
    if (typeof window === "undefined") return;
    const target = getExternalUrl();
    const clean = target.replace(/^https?:\/\//, "");
    const fallback = encodeURIComponent(target);
    window.location.href = `intent://${clean}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${fallback};end`;
  }

  async function handleInstallClick() {
    if (isInstalled) {
      setHint("অ্যাপটি ইতিমধ্যে ইনস্টল করা আছে।");
      return;
    }

    const info = detectBrowser();
    setBrowser(info);

    if (info.isInApp) {
      await copyLink();
      if (info.isAndroid) {
        openChromeAndroid();
      }
      setShowModal(true);
      setHint(`${info.appName} থেকে Chrome-এ খুলুন, তারপর Install হবে।`);
      return;
    }

    if (deferredPrompt) {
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
        setHint("আবার চেষ্টা করুন।");
      } finally {
        setInstalling(false);
        setDeferredPrompt(null);
      }
      return;
    }

    setShowModal(true);
    setHint(
      info.isIos
        ? "Safari-তে Share (↑) → Add to Home Screen চাপুন।"
        : "ব্রাউজার মেনু (⋮) থেকে Install app চাপুন।"
    );
  }

  return (
    <div className="flex flex-col items-center sm:items-end gap-1">
      <style jsx>{`
        @keyframes pwaShimmer {
          0% {
            transform: translateX(-140%) skewX(-20deg);
          }
          60%,
          100% {
            transform: translateX(240%) skewX(-20deg);
          }
        }
        @keyframes pwaPulseRing {
          0% {
            transform: scale(1);
            opacity: 0.65;
          }
          75%,
          100% {
            transform: scale(1.14, 1.38);
            opacity: 0;
          }
        }
        @keyframes pwaPopIn {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .pwa-shimmer::after {
          content: "";
          position: absolute;
          inset: 0;
          width: 45%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.55),
            transparent
          );
          animation: pwaShimmer 2.8s ease-in-out infinite;
          pointer-events: none;
        }
        .pwa-ring {
          animation: pwaPulseRing 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        .pwa-modal {
          animation: pwaPopIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      <div className="relative inline-flex items-center">
        {!isInstalled && !installing && (
          <span
            aria-hidden="true"
            className="pwa-ring pointer-events-none absolute -inset-0.5 rounded-lg border border-amber-300/80"
          />
        )}

        <button
          type="button"
          onClick={handleInstallClick}
          disabled={installing}
          className={`pwa-shimmer group relative overflow-hidden inline-flex items-center gap-1.5 rounded-lg border border-amber-400/70 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 px-3 py-1.5 text-[11px] font-extrabold text-emerald-950 shadow-md shadow-amber-500/20 hover:shadow-lg hover:shadow-amber-400/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] disabled:opacity-60 transition-all duration-200 cursor-pointer`}
        >
          <span
            className={`text-xs transition-transform duration-300 ${
              installing
                ? "animate-bounce"
                : "group-hover:scale-110 group-hover:-rotate-6"
            }`}
          >
            📲
          </span>
          <span className="relative z-10">
            {isInstalled
              ? "App Ready"
              : installing
                ? "Installing..."
                : "Install App"}
          </span>
        </button>
      </div>

      {hint && (
        <span className="text-[10px] text-amber-200/90 text-center sm:text-right max-w-[260px] transition-opacity duration-200">
          {hint}
        </span>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4">
          <div className="pwa-modal w-full max-w-sm rounded-2xl border border-amber-400/50 bg-emerald-950 p-5 text-white shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  WafiRan App Install
                </p>
                <h3 className="text-base font-black">
                  {browser.isInApp
                    ? `${browser.appName} থেকে বাইরে খুলুন`
                    : "হোম স্ক্রিনে অ্যাপ যুক্ত করুন"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg bg-emerald-900 px-2 py-1 text-xs font-bold text-amber-200 hover:bg-emerald-800 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {browser.isInApp ? (
              <div className="space-y-2 text-xs text-emerald-100/90 leading-relaxed">
                <p>
                  <strong>{browser.appName}</strong>-এর ভেতরের ব্রাউজার সরাসরি অ্যাপ ইনস্টল করতে দেয় না।
                </p>
                <p>
                  ১. <strong>Chrome-এ খুলুন</strong> চাপুন (না খুললে উপরের <strong>⋮ / ...</strong> থেকে <strong>Open in Chrome</strong> দিন)।
                </p>
                <p>
                  ২. Chrome-এ খোলার পর আবার <strong>Install App</strong> চাপলেই অ্যাপ ইনস্টল হবে।
                </p>
              </div>
            ) : browser.isIos ? (
              <div className="space-y-2 text-xs text-emerald-100/90 leading-relaxed">
                <p>১. Safari-তে <strong>Share (↑)</strong> বাটনে চাপুন।</p>
                <p>২. <strong>Add to Home Screen</strong> সিলেক্ট করুন।</p>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-emerald-100/90 leading-relaxed">
                <p>
                  ব্রাউজারের <strong>⋮</strong> মেনু থেকে <strong>Install app</strong> চাপুন।
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {browser.isAndroid && browser.isInApp && (
                <button
                  type="button"
                  onClick={openChromeAndroid}
                  className="flex-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-black text-emerald-950 hover:bg-amber-300 active:scale-[0.98] transition cursor-pointer"
                >
                  Chrome-এ খুলুন
                </button>
              )}

              <button
                type="button"
                onClick={copyLink}
                className="flex-1 rounded-xl border border-amber-400/50 bg-emerald-900 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-emerald-800 active:scale-[0.98] transition cursor-pointer"
              >
                {copied ? "লিংক কপি হয়েছে ✓" : "লিংক কপি করুন"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}