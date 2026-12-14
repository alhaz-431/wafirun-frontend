"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { MarqueeItem } from "@/types";

export default function MarqueeBar() {
  const [items, setItems] = useState<MarqueeItem[]>([]);

  useEffect(() => {
    api
      .getMarquee()
      .then((res) => {
        const list = Array.isArray(res.data)
          ? res.data
          : res.data?.marquees || [];
        const active = list.filter((m: MarqueeItem) => m.isActive !== false);
        setItems(active);
      })
      .catch(() => {
        setItems([]);
      });
  }, []);

  if (items.length === 0) return null;

  const text = items.map((m) => m.text).join("  •  ");

  return (
    <div className="bg-emerald-950 text-emerald-50 text-xs py-2 px-4 overflow-hidden">
      <div className="mx-auto max-w-7xl truncate font-medium">📢 {text}</div>
    </div>
  );
}