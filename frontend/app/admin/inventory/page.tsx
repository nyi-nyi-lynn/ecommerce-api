"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { PermissionGate } from "@/components/auth/permission-gate";
import { api } from "@/lib/api-client";
type InventoryData={summary:{totalProducts:number;lowStockProducts:number;outOfStockProducts:number;lowStockThreshold:number};bestSellingProducts:Array<{productId:string;name:string;sku:string;stockQuantity:number;unitsSold:number}>};
export default function AdminInventoryPage(){
 const [data,setData]=useState<InventoryData|null>(null);const [error,setError]=useState("");const [loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;api.get<InventoryData>("/admin/dashboard/products?limit=20&lowStockThreshold=5",true).then(v=>{if(active)setData(v)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load inventory analytics")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
 const rows=data?.bestSellingProducts??[];
 return <PermissionGate permissions={["product:read","stock:read","order:read"]} requireAll><main className="admin-shell"><AdminSidebar/><section className="admin-content"><header className="admin-topbar"><span>Management / Inventory</span><Link href="/">View storefront ↗</Link></header><div className="admin-heading"><p className="eyebrow">STOCK CONTROL</p><h1>Inventory.</h1><p>Stock health and best-selling product inventory from dashboard analytics.</p></div>
 {loading?<p>Loading inventory…</p>:error?<p className="form-notice form-notice--error">{error}</p>:null}
 <div className="admin-metric-grid admin-metric-grid-three"><article className="admin-metric-card"><div><span>Tracked products</span><b>◇</b></div><strong>{data?.summary.totalProducts??"—"}</strong><small>All products</small></article><article className="admin-metric-card"><div><span>Low stock</span><b>!</b></div><strong>{data?.summary.lowStockProducts??"—"}</strong><small>At or below {data?.summary.lowStockThreshold??5} units</small></article><article className="admin-metric-card"><div><span>Out of stock</span><b>○</b></div><strong>{data?.summary.outOfStockProducts??"—"}</strong><small>Zero available units</small></article></div>
 <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>SKU</th><th>AVAILABLE</th><th>UNITS SOLD</th><th>STOCK HEALTH</th></tr></thead><tbody>{rows.map(p=><tr key={p.productId}><td><strong>{p.name}</strong></td><td>{p.sku}</td><td>{p.stockQuantity}</td><td>{p.unitsSold}</td><td><span className={p.stockQuantity===0?"admin-state admin-state-danger":p.stockQuantity<=5?"admin-state admin-state-warning":"admin-state admin-state-active"}>{p.stockQuantity===0?"Out of stock":p.stockQuantity<=5?"Low stock":"Healthy"}</span></td></tr>)}</tbody></table></div>
 <p className="admin-data-note">This view uses dashboard product analytics. Stock adjustments and movement history are separate protected operations requiring stock:update and stock:read.</p>
 </section></main></PermissionGate>;
}
