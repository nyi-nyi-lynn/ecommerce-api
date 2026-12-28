"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { PermissionGate } from "@/components/auth/permission-gate";
import { api } from "@/lib/api-client";
type ProductRow={id:string;name:string;slug:string;sku:string;price:string|number;isActive:boolean;category?:{name:string};stock?:{availableQuantity:number}};
export default function AdminProductsPage(){
 const [rows,setRows]=useState<ProductRow[]>([]);const [search,setSearch]=useState("");const [error,setError]=useState("");const [loading,setLoading]=useState(true);
 async function load(){setLoading(true);try{const r=await api.get<{items:ProductRow[]}>("/products/admin?page=1&limit=100",true);setRows(r.items??[]);setError("")}catch(e){setError(e instanceof Error?e.message:"Unable to load products")}finally{setLoading(false)}}
 useEffect(()=>{void load()},[]);
 async function toggle(p:ProductRow){try{await api.patch(`/products/${p.id}/${p.isActive?"deactivate":"activate"}`,undefined,true);await load()}catch(e){setError(e instanceof Error?e.message:"Unable to update product")}}
 const visible=rows.filter(p=>p.name.toLowerCase().includes(search.toLowerCase())||p.sku.toLowerCase().includes(search.toLowerCase()));
 return <PermissionGate permissions={["product:update"]}><main className="admin-shell"><AdminSidebar/><section className="admin-content"><header className="admin-topbar"><span>Management / Products</span><Link href="/">View storefront ↗</Link></header><div className="admin-heading"><p className="eyebrow">CATALOGUE MANAGEMENT</p><h1>Products.</h1><p>Manage live product availability and catalogue records.</p></div>
 <div className="admin-toolbar"><input aria-label="Search products" onChange={e=>setSearch(e.target.value)} placeholder="Search products..." value={search}/><span className="admin-record-count">{visible.length} products</span></div>
 {loading?<p>Loading products…</p>:error?<p className="form-notice form-notice--error">{error}</p>:null}
 <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>SKU</th><th>PRICE</th><th>STOCK</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{visible.map(p=><tr key={p.id}><td><strong>{p.name}</strong></td><td>{p.category?.name??"—"}</td><td>{p.sku}</td><td>{Number(p.price).toLocaleString()}</td><td>{p.stock?.availableQuantity??0}</td><td><span className={p.isActive?"admin-state admin-state-active":"admin-state admin-state-muted"}>{p.isActive?"Active":"Inactive"}</span></td><td><button className="admin-filter" onClick={()=>void toggle(p)} type="button">{p.isActive?"Deactivate":"Activate"}</button></td></tr>)}</tbody></table></div>
 <p className="admin-data-note">Product activation uses the protected backend product endpoints. Product creation and editing require the corresponding form and media upload workflow.</p>
 </section></main></PermissionGate>;
}
