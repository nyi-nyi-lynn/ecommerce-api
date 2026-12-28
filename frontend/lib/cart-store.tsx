"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { products, type Product } from "@/lib/catalog-data";

export type CartLine = { productSlug: string; quantity: number };
type CartContextValue = {
  lines: CartLine[]; itemCount: number; subtotal: number; hydrated: boolean; serverCart: boolean;
  addItem: (product: Product, quantity?: number) => Promise<void>;
  updateQuantity: (slug: string, quantity: number) => Promise<void>;
  removeItem: (slug: string) => Promise<void>;
  clearCart: () => Promise<void>;
};
type ServerCart = { items: Array<{ productId: string; quantity: number; product: { id: string; slug: string; price: string | number } }>; totalItems?: number; estimatedSubtotal?: string | number };
const STORAGE_KEY = "northstar-cart-v1";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [serverCart, setServerCart] = useState(false);
  const { user } = useAuth();

  const syncServerCart = useCallback(async () => {
    if (!user) { setServerCart(false); return; }
    const data = await api.get<ServerCart>("/cart", true);
    setLines(data.items.map((item) => ({ productSlug: item.product.slug, quantity: item.quantity })));
    setServerCart(true);
  }, [user]);

  useEffect(() => {
    if (user) {
      syncServerCart().catch(() => setServerCart(false)).finally(() => setHydrated(true));
      return;
    }
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setLines(parsed.filter((line): line is CartLine =>
          typeof line?.productSlug === "string" && products.some((product) => product.slug === line.productSlug) &&
          Number.isInteger(line?.quantity) && line.quantity > 0
        ));
      }
    } catch { window.localStorage.removeItem(STORAGE_KEY); }
    setServerCart(false); setHydrated(true);
  }, [user, syncServerCart]);

  useEffect(() => {
    if (hydrated && !user && !serverCart) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [hydrated, user, serverCart, lines]);

  const addItem = useCallback(async (product: Product, quantity = 1) => {
    if (product.stock < 1 || !Number.isInteger(quantity) || quantity < 1) return;
    if (user) {
      await api.post("/cart/items", { productId: product.id, quantity }, true);
      await syncServerCart(); return;
    }
    setLines((current) => {
      const existing = current.find((line) => line.productSlug === product.slug);
      if (existing) return current.map((line) => line.productSlug === product.slug ? { ...line, quantity: line.quantity + quantity } : line);
      return [...current, { productSlug: product.slug, quantity }];
    });
  }, [user, syncServerCart]);

  const updateQuantity = useCallback(async (slug: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    const product = products.find((item) => item.slug === slug);
    if (!product) return;
    if (user) { await api.patch(`/cart/items/${product.id}`, { quantity }, true); await syncServerCart(); return; }
    setLines((current) => current.map((line) => line.productSlug === slug ? { ...line, quantity } : line));
  }, [user, syncServerCart]);

  const removeItem = useCallback(async (slug: string) => {
    const product = products.find((item) => item.slug === slug);
    if (user && product) { await api.delete(`/cart/items/${product.id}`, true); await syncServerCart(); return; }
    setLines((current) => current.filter((line) => line.productSlug !== slug));
  }, [user, syncServerCart]);

  const clearCart = useCallback(async () => {
    if (user) { await api.delete("/cart", true); await syncServerCart(); return; }
    setLines([]);
  }, [user, syncServerCart]);

  const value = useMemo(() => {
    const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
    const subtotal = lines.reduce((sum, line) => sum + (products.find((product) => product.slug === line.productSlug)?.price ?? 0) * line.quantity, 0);
    return { lines, itemCount, subtotal, hydrated, serverCart, addItem, updateQuantity, removeItem, clearCart };
  }, [lines, hydrated, serverCart, addItem, updateQuantity, removeItem, clearCart]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider.");
  return context;
}
