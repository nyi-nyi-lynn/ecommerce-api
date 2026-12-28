"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { PermissionGate } from "@/components/auth/permission-gate";
import { api } from "@/lib/api-client";
type CmsDocument={id:string;key:string;title:string;status:string;updatedAt:string};
export default function AdminContentPage(){
 const [items,setItems]=useState<CmsDocument[]>([]);const [filter,setFilter]=useState("ALL");const [error,setError]=useState("");const [loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;api.get<{items:CmsDocument[]}>("/cms/documents?page=1&limit=100",true).then(v=>{if(active)setItems(v.items??[])}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load CMS documents")}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
 const visible=items.filter(d=>filter==="ALL"||d.status===filter);
 return <PermissionGate permissions={["cms:read"]}><main className="admin-shell"><AdminSidebar/><section className="admin-content"><header className="admin-topbar"><span>Management / Content</span><Link href="/">View storefront ↗</Link></header><div className="admin-heading"><p className="eyebrow">STOREFRONT CMS</p><h1>Content.</h1><p>Manage page documents and publication state.</p></div>
 <div className="admin-toolbar"><div className="admin-filter-row">{["ALL","PUBLISHED","DRAFT"].map(s=><button aria-pressed={filter===s} className={filter===s?"admin-filter admin-filter-active":"admin-filter"} key={s} onClick={()=>setFilter(s)} type="button">{s==="ALL"?"All pages":s}</button>)}</div><span className="admin-record-count">{visible.length} pages</span></div>
 {loading?<p>Loading CMS documents…</p>:error?<p className="form-notice form-notice--error">{error}</p>:null}
 <div className="admin-cms-list">{visible.map(d=><article className="admin-cms-card" key={d.id}><span className="admin-cms-icon">▤</span><div className="admin-cms-copy"><strong>{d.title}</strong><small>/{d.key} · Updated {new Date(d.updatedAt).toLocaleDateString()}</small></div><span className={d.status==="PUBLISHED"?"admin-state admin-state-active":"admin-state admin-state-warning"}>{d.status}</span></article>)}</div>
 <div className="admin-dashboard-note"><strong>Public page visibility</strong><span>Published CMS pages are publicly readable without login through /api/cms/pages. This management list uses the protected /api/cms/documents endpoint.</span></div>
 </section></main></PermissionGate>;
}
