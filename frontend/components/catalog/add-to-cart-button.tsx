"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-store";
import type { Product } from "@/lib/catalog-data";

export function AddToCartButton({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const unavailable = product.stock < 1;

  function handleAdd() {
    if (unavailable) return;
    addItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  return (
    <Button disabled={unavailable} onClick={handleAdd} size="lg" type="button">
      {unavailable ? "Out of stock" : added ? "Added to bag ✓" : "Add to bag"}
    </Button>
  );
}
