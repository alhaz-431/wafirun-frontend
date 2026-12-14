import type { Metadata } from "next";
import React from "react";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import FloatingSupport from "@/components/FloatingSupport";

export const metadata: Metadata = {
  title: "Wafi Ran — Online Store",
  description: "Wafi Ran e-commerce storefront and store management",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <StoreProvider>
          {children}
          <FloatingSupport />
        </StoreProvider>
      </body>
    </html>
  );
}