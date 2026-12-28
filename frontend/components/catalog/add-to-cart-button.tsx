"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-store";
import type { Product } from "@/lib/catalog-data";
export function AddToCartButton({product}:{product:Product}){
 const {addItem}=useCart();const [added,setAdded]=useState(false);const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 async function handleAdd(){if(product.stock<1)return;setBusy(true);setError("");try{await addItem(product);setAdded(true);window.setTimeout(()=>setAdded(false),1800)}catch(e){setError(e instanceof Error?e.message:"Unable to add item to your bag")}finally{setBusy(false)}}
 return <><Button disabled={product.stock<1||busy} onClick={()=>void handleAdd()} size="lg" type="button">{product.stock<1?"Out of stock":busy?"Adding…":added?"Added to bag ✓":"Add to bag"}</Button>{error&&<p aria-live="polite" className="form-notice form-notice--error">{error}</p>}</>
}
