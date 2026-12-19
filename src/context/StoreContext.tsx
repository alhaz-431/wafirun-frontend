"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "@/lib/api";
import {
  calculateDiscountedPrice,
  getActiveOfferForCategory,
  getOfferDiscountPercent,
  OfferCardItem,
  readOffersFromStorage,
} from "@/lib/offers";
import { CartItem, Product, User } from "@/types";

interface StoreContextType {
  user: User | null;
  loadingUser: boolean;
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  updateQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartCount: number;
  subtotal: number;
  getItemUnitPrice: (product: Product) => number;
  login: (phone: string, password: string) => Promise<User>;
  register: (
    name: string,
    phone: string,
    password: string,
    email?: string
  ) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | null>(null);

function getProductId(product: any): string {
  return String(product?.id ?? product?._id ?? "");
}

function resolveProductCategoryInfo(product: any): {
  name?: string;
  slug?: string;
} {
  const cat = product?.category;
  if (typeof cat === "string") {
    return { name: cat, slug: cat };
  }
  if (cat && typeof cat === "object") {
    return {
      name: cat.name || cat.title || product?.categoryName,
      slug: cat.slug || cat.name || cat.title,
    };
  }
  return {
    name: product?.categoryName || product?.categoryTitle,
    slug: product?.categorySlug,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [offers, setOffers] = useState<OfferCardItem[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("wafiran_cart");
      if (saved) {
        setCart(JSON.parse(saved));
      }
    } catch {
      // ignore storage errors
    }

    const syncOffers = () => setOffers(readOffersFromStorage());
    syncOffers();

    window.addEventListener("storage", syncOffers);
    window.addEventListener("wafiran-offers-updated", syncOffers);

    return () => {
      window.removeEventListener("storage", syncOffers);
      window.removeEventListener("wafiran-offers-updated", syncOffers);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("wafiran_cart", JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  async function refreshUser(): Promise<void> {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoadingUser(false);
      return;
    }

    try {
      const res = await api.me();
      setUser(res.data?.user || res.data || null);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }

  useEffect(() => {
    refreshUser();
  }, []);

  function getItemUnitPrice(product: Product): number {
    const pAny = product as any;
    const basePrice = Number(pAny?.price ?? 0);
    if (basePrice <= 0) return 0;

    const { name, slug } = resolveProductCategoryInfo(pAny);
    const activeOffer = getActiveOfferForCategory(offers, name, slug);
    const offerPct = getOfferDiscountPercent(activeOffer);

    if (offerPct > 0) {
      return calculateDiscountedPrice(basePrice, offerPct);
    }

    const legacyDiscount = Number(pAny?.discountPrice);
    if (!Number.isNaN(legacyDiscount) && legacyDiscount > 0 && legacyDiscount < basePrice) {
      return legacyDiscount;
    }

    return basePrice;
  }

  function addToCart(product: Product, quantity = 1): void {
    const targetId = getProductId(product);
    const normalizedProduct: Product = {
      ...product,
      id: targetId || product.id,
    };

    setCart((prev) => {
      const existing = prev.find(
        (item) => getProductId(item.product) === targetId
      );
      if (existing) {
        return prev.map((item) =>
          getProductId(item.product) === targetId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product: normalizedProduct, quantity }];
    });
  }

  function updateQty(productId: string, quantity: number): void {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        getProductId(item.product) === String(productId)
          ? { ...item, quantity }
          : item
      )
    );
  }

  function removeFromCart(productId: string): void {
    setCart((prev) =>
      prev.filter((item) => getProductId(item.product) !== String(productId))
    );
  }

  function clearCart(): void {
    setCart([]);
  }

  async function login(phone: string, password: string): Promise<User> {
    const res = await api.login({ phone, password });
    if (res.data?.token) {
      setToken(res.data.token);
    }
    const loggedInUser = res.data?.user as User;
    setUser(loggedInUser || null);
    return loggedInUser;
  }

  async function register(
    name: string,
    phone: string,
    password: string,
    email?: string
  ): Promise<User> {
    const res = await api.register({ name, phone, password, email });
    if (res.data?.token) {
      setToken(res.data.token);
    }
    const createdUser = res.data?.user as User;
    setUser(createdUser || null);
    return createdUser;
  }

  function logout(): void {
    clearToken();
    setUser(null);
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const subtotal = cart.reduce((sum, item) => {
    const unitPrice = getItemUnitPrice(item.product);
    return sum + unitPrice * item.quantity;
  }, 0);

  return (
    <StoreContext.Provider
      value={{
        user,
        loadingUser,
        cart,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        cartCount,
        subtotal,
        getItemUnitPrice,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextType {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}