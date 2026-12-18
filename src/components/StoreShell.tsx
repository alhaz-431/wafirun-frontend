"use client";

import React, { Suspense } from "react";
import { usePathname } from "next/navigation";
import FloatingSupport from "@/components/FloatingSupport";
import { SiteNavbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/footer";

function StoreChromeInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const isHomeRoute = pathname === "/";

  if (isAdminRoute) {
    return (
      <>
        <div className="flex-1">{children}</div>
        <div className="mb-16 md:mb-0">
          <FloatingSupport />
        </div>
      </>
    );
  }

  return (
    <>
      <SiteNavbar />
      <main className="flex-1 min-w-0 overflow-x-clip">{children}</main>
      <SiteFooter showGuide={isHomeRoute} />
      <div className="mb-16 md:mb-0">
        <FloatingSupport />
      </div>
    </>
  );
}

export function StoreChrome({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="flex-1">{children}</div>}>
      <StoreChromeInner>{children}</StoreChromeInner>
    </Suspense>
  );
}