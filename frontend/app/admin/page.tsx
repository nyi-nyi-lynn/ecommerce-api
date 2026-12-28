"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { PermissionGate } from "@/components/auth/permission-gate";
import { api } from "@/lib/api-client";
type Overview = { totalRevenue: string | number; totalOrders: number; totalCustomers: number; totalProducts: number; pendingOrders: number; lowStockProducts: number; outOfStockProducts: number; lowStockThreshold: number };
const shortcuts = [
  { title: "Review orders", detail: "Check new purchases and fulfillment progress.", href: "/admin/orders", icon: "O" },
  { title: "Manage products", detail: "Update catalogue details and availability.", href: "/admin/products", icon: "P" },
  { title: "Check inventory", detail: "Review stock levels and movement history.", href: "/admin/inventory", icon: "I" },
  { title: "Edit storefront content", detail: "Manage page documents and publication.", href: "/admin/content", icon: "C" },
];
export default function AdminHomePage() {
 const [data,setData]=useState<Overview|null>(null); const [error,setError]=useState(""); const [loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;api.get<Overview>("/admin/dashboard/overview?lowStockThreshold=5",true).then(v=>{if(active)setData(v)}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load dashboard")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
 const metrics=[{label:"Total revenue",value:data?new Intl.NumberFormat("en-US",{style:"currency",currency:"MMK",maximumFractionDigits:0}).format(Number(data.totalRevenue)):"—",detail:"Paid, non-cancelled orders",icon:"↗"},{label:"Total orders",value:data?.totalOrders??"—",detail:`${data?.pendingOrders??0} pending orders`,icon:"▤"},{label:"Customers",value:data?.totalCustomers??"—",detail:"Registered customers",icon:"◎"},{label:"Products",value:data?.totalProducts??"—",detail:`${data?.lowStockProducts??0} low stock · ${data?.outOfStockProducts??0} out`,icon:"◇"}];
 return <PermissionGate permissions={["order:read","payment:read","product:read","stock:read","user:read"]} requireAll><main className="admin-shell"><AdminSidebar/><section className="admin-content"><header className="admin-topbar"><span>Workspace / Overview</span><Link href="/">View storefront ↗</Link></header>
 <div className="admin-heading admin-heading-wide"><div><p className="eyebrow">NORTHSTAR WORKSPACE</p><h1>Good things start here.</h1><p>Your store at a glance, updated from the live backend.</p></div><span className="admin-preview-label">LIVE API DATA</span></div>
 {loading?<p>Loading dashboard metrics…</p>:error?<p className="form-notice form-notice--error">{error}</p>:null}
 <div className="admin-metric-grid">{metrics.map(m=><article className="admin-metric-card" key={m.label}><div><span>{m.label}</span><b>{m.icon}</b></div><strong>{m.value}</strong><small>{m.detail}</small></article>)}</div>
 <div className="admin-section-heading"><div><p className="eyebrow">QUICK ACCESS</p><h2>Your workspace</h2></div></div>
 <div className="admin-shortcut-grid">{shortcuts.map(item=><Link className="admin-shortcut-card" href={item.href} key={item.href}><span className="admin-shortcut-icon">{item.icon}</span><span><strong>{item.title}</strong><small>{item.detail}</small></span><b>↗</b></Link>)}</div>
 <div className="admin-dashboard-note"><strong>Revenue definition</strong><span>Revenue is based on paid, non-cancelled orders, using the backend dashboard calculation.</span></div>
 </section></main></PermissionGate>;
}
