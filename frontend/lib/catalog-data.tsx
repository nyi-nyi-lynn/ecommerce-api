"use client";
import { createContext,useContext,useEffect,useMemo,useState,type ReactNode } from "react";
import { api } from "@/lib/api-client";

export type Category={id:string;name:string;slug:string;description:string;symbol:string;tone:string;imageUrl?:string|null;isActive?:boolean};
export type Product={id:string;name:string;slug:string;categorySlug:string;categoryName:string;brand:string;description:string;price:number;originalPrice:number|null;symbol:string;tone:string;badge?:string;stock:number;imageUrl?:string|null;sku?:string;isActive?:boolean};
type ApiCategory={id:string;name:string;slug:string;description?:string|null;imageUrl?:string|null;isActive?:boolean};
type ApiProduct={id:string;name:string;slug:string;sku?:string;description?:string|null;price:string|number;originalPrice?:string|number|null;imageUrl?:string|null;isActive?:boolean;category?:{id:string;name:string;slug:string};brand?:{name:string}|null;stock?:{availableQuantity:number;inStock:boolean}};
type CatalogValue={categories:Category[];products:Product[];loading:boolean;error:string;refresh:()=>Promise<void>};
const CatalogContext=createContext<CatalogValue|null>(null);
const symbols=["◉","⌂","◇","✳","✿","◖","◒","▱"],tones=["sage","sand","rose","lavender","mint"];
function toCategory(c:ApiCategory,index:number):Category{return {id:c.id,name:c.name,slug:c.slug,description:c.description??"",symbol:symbols[index%symbols.length],tone:tones[index%tones.length],imageUrl:c.imageUrl,isActive:c.isActive};}
function toProduct(p:ApiProduct,index:number):Product{return {id:p.id,name:p.name,slug:p.slug,sku:p.sku,categorySlug:p.category?.slug??"",categoryName:p.category?.name??"Uncategorised",brand:p.brand?.name??"",description:p.description??"",price:Number(p.price),originalPrice:p.originalPrice==null?null:Number(p.originalPrice),symbol:symbols[index%symbols.length],tone:tones[index%tones.length],badge:p.originalPrice!=null?"SALE":undefined,stock:p.stock?.availableQuantity??0,imageUrl:p.imageUrl,isActive:p.isActive};}
export function CatalogProvider({children}:{children:ReactNode}){
 const [categories,setCategories]=useState<Category[]>([]);const [products,setProducts]=useState<Product[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 async function refresh(){
  setLoading(true);setError("");
  const [categoryResult,productResult]=await Promise.allSettled([
   api.get<unknown>("/categories"),
   api.get<unknown>("/products?page=1&limit=100")
  ]);
  const getRows=<T,>(result:PromiseSettledResult<unknown>):T[]=>{
   if(result.status!=="fulfilled")return [];
   const value=result.value;
   if(Array.isArray(value))return value as T[];
   if(value&&typeof value==="object"){
    const record=value as {items?:unknown;data?:unknown};
    if(Array.isArray(record.items))return record.items as T[];
    if(Array.isArray(record.data))return record.data as T[];
   }
   return [];
  };
  const categoryRows=getRows<ApiCategory>(categoryResult);
  const productRows=getRows<ApiProduct>(productResult);
  setCategories(categoryRows.map(toCategory));
  setProducts(productRows.map(toProduct));
  const failures=[categoryResult,productResult].filter((result)=>result.status==="rejected");
  if(categoryResult.status==="rejected"){
   setError(categoryResult.reason instanceof Error?categoryResult.reason.message:"Unable to load categories");
  }else if(productResult.status==="rejected"){
   setError(productResult.reason instanceof Error?productResult.reason.message:"Unable to load products");
  }else if(categoryResult.status==="fulfilled"&&!Array.isArray(categoryResult.value)&&categoryRows.length===0){
   setError("The categories API returned an unexpected response format.");
  }else if(productResult.status==="fulfilled"&&!Array.isArray(productResult.value)&&productRows.length===0){
   const value=productResult.value;
   if(!(value&&typeof value==="object"&&("items" in value||"data" in value)))setError("The products API returned an unexpected response format.");
  }
  void failures;
  setLoading(false);
 }
 useEffect(()=>{void refresh()},[]);
 const value=useMemo(()=>({categories,products,loading,error,refresh}),[categories,products,loading,error]);
 return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}
export function useCatalog(){const v=useContext(CatalogContext);if(!v)throw new Error("useCatalog must be used within CatalogProvider.");return v;}
export function formatPrice(price:number){return `Ks ${price.toLocaleString("en-US")}`;}
export function getProduct(slug:string){return undefined as Product|undefined;}
export function getCategory(slug:string){return undefined as Category|undefined;}
