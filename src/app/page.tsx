"use client";

import React, { useEffect, useState } from "react";
import HeroBanner from "@/components/HeroBanner";
import CategoryFilter from "@/components/CategoryBar";
import ProductGrid from "@/components/ProductGrid";
import { api } from "@/lib/api";
import { Category, Product } from "@/types";

export default function HomePage() {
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

  const filtered = products.filter((p) => {
    return (
      !selectedSlug ||
      p.category?.slug === selectedSlug ||
      p.categoryId === selectedSlug
    );
  });

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-7xl px-4 pb-10 space-y-6">
        <HeroBanner />
        <CategoryFilter
          categories={categories}
          selectedSlug={selectedSlug}
          onSelect={setSelectedSlug}
        />
        <ProductGrid products={filtered} loading={loading} />
      </main>
    </div>
  );
}