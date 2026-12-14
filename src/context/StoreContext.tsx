"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "@/lib/api";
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

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("wafiran_cart");
      if (saved) {
        setCart(JSON.parse(saved));
      }
    } catch {
      // ignore storage errors
    }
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

  function addToCart(product: Product, quantity = 1): void {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  }

  function updateQty(productId: string, quantity: number): void {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  }

  function removeFromCart(productId: string): void {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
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
    const unitPrice = item.product.discountPrice ?? item.product.price;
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