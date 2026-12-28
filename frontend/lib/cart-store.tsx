"use client";
import {createContext,useCallback,useContext,useEffect,useMemo,useState,type ReactNode} from "react";
import {api} from "@/lib/api-client";
import {useAuth} from "@/lib/auth-context";
import {useCatalog,type Product} from "@/lib/catalog-data";
export type CartLine={productSlug:string;quantity:number};
type CartContextValue={lines:CartLine[];itemCount:number;subtotal:number;hydrated:boolean;serverCart:boolean;addItem:(product:Product,quantity?:number)=>Promise<void>;updateQuantity:(slug:string,quantity:number)=>Promise<void>;removeItem:(slug:string)=>Promise<void>;clearCart:()=>Promise<void>};
type ServerCart={items:Array<{quantity:number;product:{slug:string}} >};
const STORAGE_KEY="northstar-cart-v1";const CartContext=createContext<CartContextValue|null>(null);
export function CartProvider({children}:{children:ReactNode}){
 const [lines,setLines]=useState<CartLine[]>([]);const [hydrated,setHydrated]=useState(false);const [serverCart,setServerCart]=useState(false);
 const {user}=useAuth();const {products,loading:catalogLoading}=useCatalog();
 const syncServerCart=useCallback(async()=>{if(!user){setServerCart(false);return;}if(catalogLoading)return;const guestRaw=window.localStorage.getItem(STORAGE_KEY);if(guestRaw){try{const guest=JSON.parse(guestRaw) as CartLine[];for(const line of guest){const p=products.find(item=>item.slug===line.productSlug);if(p&&line.quantity>0)await api.post("/cart/items",{productId:p.id,quantity:line.quantity},true)}window.localStorage.removeItem(STORAGE_KEY)}catch{/* Keep the guest cart for a later retry. */}}
 const data=await api.get<ServerCart>("/cart",true);setLines(data.items.map(i=>({productSlug:i.product.slug,quantity:i.quantity})));setServerCart(true)},[user,products,catalogLoading]);
 useEffect(()=>{let active=true;if(user){if(catalogLoading)return;syncServerCart().catch(()=>{if(active)setServerCart(false)}).finally(()=>{if(active)setHydrated(true)});return()=>{active=false}}try{const saved=window.localStorage.getItem(STORAGE_KEY);if(saved){const parsed:unknown=JSON.parse(saved);if(Array.isArray(parsed))setLines(parsed.filter((line):line is CartLine=>typeof line?.productSlug==="string"&&Number.isInteger(line?.quantity)&&line.quantity>0))}}catch{window.localStorage.removeItem(STORAGE_KEY)}setServerCart(false);setHydrated(true);return()=>{active=false}},[user,catalogLoading,syncServerCart]);
 useEffect(()=>{if(hydrated&&!user&&!serverCart)window.localStorage.setItem(STORAGE_KEY,JSON.stringify(lines))},[hydrated,user,serverCart,lines]);
 const addItem=useCallback(async(product:Product,quantity=1)=>{if(product.stock<1||!Number.isInteger(quantity)||quantity<1)return;if(user){await api.post("/cart/items",{productId:product.id,quantity},true);await syncServerCart();return}setLines(current=>{const existing=current.find(l=>l.productSlug===product.slug);return existing?current.map(l=>l.productSlug===product.slug?{...l,quantity:l.quantity+quantity}:l):[...current,{productSlug:product.slug,quantity}]})},[user,syncServerCart]);
 const updateQuantity=useCallback(async(slug:string,quantity:number)=>{if(!Number.isInteger(quantity)||quantity<1)return;const p=products.find(x=>x.slug===slug);if(!p)return;if(user){await api.patch("/cart/items/"+p.id,{quantity},true);await syncServerCart();return}setLines(current=>current.map(l=>l.productSlug===slug?{...l,quantity}:l))},[user,products,syncServerCart]);
 const removeItem=useCallback(async(slug:string)=>{const p=products.find(x=>x.slug===slug);if(user&&p){await api.delete("/cart/items/"+p.id,true);await syncServerCart();return}setLines(current=>current.filter(l=>l.productSlug!==slug))},[user,products,syncServerCart]);
 const clearCart=useCallback(async()=>{if(user){await api.delete("/cart",true);await syncServerCart();return}setLines([])},[user,syncServerCart]);
 const value=useMemo(()=>({lines,itemCount:lines.reduce((n,l)=>n+l.quantity,0),subtotal:lines.reduce((n,l)=>n+(products.find(p=>p.slug===l.productSlug)?.price??0)*l.quantity,0),hydrated,serverCart,addItem,updateQuantity,removeItem,clearCart}),[lines,products,hydrated,serverCart,addItem,updateQuantity,removeItem,clearCart]);
 return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
export function useCart(){const value=useContext(CartContext);if(!value)throw new Error("useCart must be used within CartProvider.");return value}
