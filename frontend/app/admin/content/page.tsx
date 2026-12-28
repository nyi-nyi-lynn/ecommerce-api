"use client";
import Link from "next/link";
import {useEffect,useState,type FormEvent} from "react";
import {AdminSidebar} from "@/components/admin-sidebar";
import {PermissionGate} from "@/components/auth/permission-gate";
import {api} from "@/lib/api-client";
type CmsDocument={key:string;title:string;seoTitle?:string|null;seoDescription?:string|null;ogImageUrl?:string|null};
export default function AdminContentPage(){
 const [items,setItems]=useState<CmsDocument[]>([]);const [key,setKey]=useState("");const [title,setTitle]=useState("");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 async function load(){const data=await api.get<{items:CmsDocument[]}>("/cms/pages?page=1&limit=100");setItems(data.items??[])}
 useEffect(()=>{void load().catch(e=>setMessage(e instanceof Error?e.message:"Unable to load published CMS pages"))},[]);
 async function create(event:FormEvent){event.preventDefault();setBusy(true);setMessage("");try{await api.post("/cms/documents",{key,title},true);setKey("");setTitle("");setMessage("Draft document created. Document editing requires cms:update.")}catch(e){setMessage(e instanceof Error?e.message:"Unable to create document")}finally{setBusy(false)}}
 return <PermissionGate permissions={["cms:create","cms:update"]}><main className="admin-shell"><AdminSidebar/><section className="admin-content"><header className="admin-topbar"><span>Management / Content</span><Link href="/">View storefront ↗</Link></header><div className="admin-heading"><p className="eyebrow">STOREFRONT CMS</p><h1>Content.</h1><p>Published pages are publicly readable. Create new CMS documents from this workspace.</p></div>
 <PermissionGate permissions={["cms:create"]}><form className="admin-panel-form" onSubmit={create}><h2>Create page document</h2><div className="admin-panel-fields"><input aria-label="Document key" onChange={e=>setKey(e.target.value)} placeholder="page-key" required value={key}/><input aria-label="Document title" onChange={e=>setTitle(e.target.value)} placeholder="Page title" required value={title}/><button className="admin-filter admin-filter-active" disabled={busy} type="submit">{busy?"Creating…":"Create draft"}</button></div></form></PermissionGate>
 <div className="admin-toolbar"><span className="admin-record-count">{items.length} published pages</span></div><div className="admin-cms-list">{items.map(d=><article className="admin-cms-card" key={d.key}><span className="admin-cms-icon">▤</span><div className="admin-cms-copy"><strong>{d.title}</strong><small>/{d.key}</small></div><span className="admin-state admin-state-active">PUBLISHED</span><Link className="admin-cms-action" href={"/pages/"+d.key}>View ↗</Link></article>)}</div>
 {message&&<p aria-live="polite" className="admin-data-note">{message}</p>}<div className="admin-dashboard-note"><strong>CMS permissions</strong><span>Public page reads use /api/cms/pages and do not require login. This UI does not request cms:read. Document creation uses cms:create; protected editing operations require cms:update.</span></div>
 </section></main></PermissionGate>;
}
