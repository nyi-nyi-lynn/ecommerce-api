"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { products, type Product } from "@/lib/catalog-data";

export type CartLine = { productSlug: string; quantity: number };
type CartContextValue = {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  hydrated: boolean;
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (slug: string, quantity: number) => void;
  removeItem: (slug: string) => void;
  clearCart: () => void;
};
const STORAGE_KEY = "northstar-cart-v1";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setLines(parsed.filter((line): line is CartLine =>
            typeof line?.productSlug === "string" &&
            products.some((product) => product.slug === line.productSlug) &&
            Number.isInteger(line?.quantity) && line.quantity > 0
          ));
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [hydrated, lines]);

  const addItem = useCallback((product: Product, quantity = 1) => {
    if (product.stock < 1 || !Number.isInteger(quantity) || quantity < 1) return;
    setLines((current) => {
      const existing = current.find((line) => line.productSlug === product.slug);
      if (existing) return current.map((line) => line.productSlug === product.slug
        ? { ...line, quantity: Math.min(line.quantity + quantity, Math.max(product.stock, line.quantity)) }
        : line);
      return [...current, { productSlug: product.slug, quantity: Math.min(quantity, product.stock) }];
    });
  }, []);

  const updateQuantity = useCallback((slug: string, quantity: number) => {
    const product = products.find((item) => item.slug === slug);
    if (!product || !Number.isInteger(quantity) || quantity < 1) return;
    setLines((current) => current.map((line) => line.productSlug === slug
      ? { ...line, quantity: Math.min(quantity, product.stock || quantity) }
      : line));
  }, []);

  const removeItem = useCallback((slug: string) => {
    setLines((current) => current.filter((line) => line.productSlug !== slug));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const value = useMemo(() => {
    const itemCount = lines.reduce((total, line) => total + line.quantity, 0);
    const subtotal = lines.reduce((total, line) => {
      const product = products.find((item) => item.slug === line.productSlug);
      return total + (product?.price ?? 0) * line.quantity;
    }, 0);
    return { lines, itemCount, subtotal, hydrated, addItem, updateQuantity, removeItem, clearCart };
  }, [lines, hydrated, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider.");
  return context;
}
