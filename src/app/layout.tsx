import type { Metadata, Viewport } from "next";
import React from "react";
import { Plus_Jakarta_Sans, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { StoreChrome } from "@/components/StoreShell";
import MobileBottomNav from "@/components/MobileBottomNav";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
});

const SITE_URL = "https://wafirun-frontend.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Wafi Ran — Online Store",
    template: "%s | Wafi Ran",
  },
  description:
    "Wafi Ran e-commerce storefront — প্রিমিয়াম কালেকশন, সহজ চেকআউট ও সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা।",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/logo.png?v=3", sizes: "32x32", type: "image/png" },
      { url: "/logo.png?v=3", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/logo.png?v=3",
    apple: "/logo.png?v=3",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "WafiRan",
  },
  keywords: [
    "Wafi Ran",
    "Online Store",
    "E-commerce Bangladesh",
    "Fashion",
    "Cash on Delivery",
  ],
  openGraph: {
    title: "Wafi Ran — Online Store",
    description:
      "প্রিমিয়াম কালেকশন ও দ্রুত ডেলিভারি — Wafi Ran Official Store.",
    url: SITE_URL,
    siteName: "Wafi Ran",
    type: "website",
    images: [
      {
        url: "/logo.png?v=3",
        width: 512,
        height: 512,
        alt: "WafiRan Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wafi Ran — Online Store",
    description:
      "প্রিমিয়াম কালেকশন ও দ্রুত ডেলিভারি — Wafi Ran Official Store.",
    images: ["/logo.png?v=3"],
  },
};

export const viewport: Viewport = {
  themeColor: "#022c22",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      className={`${plusJakartaSans.variable} ${hindSiliguri.variable}`}
    >
      <body className="min-h-screen flex flex-col overflow-x-clip bg-slate-50 text-slate-900 font-sans antialiased selection:bg-amber-300 selection:text-emerald-950">
        <StoreProvider>
          <StoreChrome>
            <div className="min-w-0 flex-1">{children}</div>
          </StoreChrome>
          <MobileBottomNav />
        </StoreProvider>
      </body>
    </html>
  );
}