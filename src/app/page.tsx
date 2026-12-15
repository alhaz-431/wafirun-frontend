"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import HeroBanner from "@/components/HeroBanner";
import CategoryFilter from "@/components/CategoryBar";
import ProductGrid from "@/components/ProductGrid";
import { api } from "@/lib/api";
import { Category, Product } from "@/types";

function HomeContent() {
  const searchParams = useSearchParams();
  const searchQuery = (searchParams?.get("search") || "").trim().toLowerCase();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStoreData() {
      try {
        const [prodRes, catRes] = await Promise.all([
          api.getProducts(),
          api.getCategories(),
        ]);
        setProducts(
          Array.isArray(prodRes.data) ? prodRes.data : prodRes.data?.products || []
        );
        setCategories(
          Array.isArray(catRes.data) ? catRes.data : catRes.data?.categories || []
        );
      } finally {
        setLoading(false);
      }
    }
    loadStoreData();
  }, []);

  const filtered = products.filter((p: any) => {
    const matchesCat =
      !selectedSlug ||
      p.category?.slug === selectedSlug ||
      p.categoryId === selectedSlug;

    const matchesSearch =
      !searchQuery ||
      String(p.name || "").toLowerCase().includes(searchQuery) ||
      String(p.description || "").toLowerCase().includes(searchQuery) ||
      String(p.category?.name || "").toLowerCase().includes(searchQuery);

    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-screen">
      <main id="products" className="mx-auto max-w-7xl px-4 pb-10 space-y-6">
        <HeroBanner />
        <CategoryFilter
          categories={categories}
          selectedSlug={selectedSlug}
          onSelect={setSelectedSlug}
        />

        {searchQuery && (
          <div className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-emerald-950/5 px-4 py-2.5 text-xs">
            <span className="font-semibold text-emerald-950">
              “<span className="font-extrabold">{searchQuery}</span>” এর জন্য{" "}
              <span className="font-extrabold text-emerald-800">{filtered.length}</span> টি পণ্য পাওয়া গেছে
            </span>
          </div>
        )}

        <ProductGrid products={filtered} loading={loading} />
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <HomeContent />
    </Suspense>
  );
}