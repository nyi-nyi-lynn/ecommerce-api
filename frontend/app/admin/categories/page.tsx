"use client";
import Link from "next/link";
import { useEffect,useState,type FormEvent } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { PermissionGate } from "@/components/auth/permission-gate";
import { api } from "@/lib/api-client";
type CategoryRow={id:string;name:string;slug:string;description?:string|null;isActive:boolean};
export default function AdminCategoriesPage(){
 const [rows,setRows]=useState<CategoryRow[]>([]);const [search,setSearch]=useState("");const [name,setName]=useState("");const [slug,setSlug]=useState("");const [description,setDescription]=useState("");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 async function load(){const data=await api.get<CategoryRow[]>("/categories");setRows(data)}
 useEffect(()=>{void load().catch(e=>setMessage(e instanceof Error?e.message:"Unable to load categories"))},[]);
 async function create(event:FormEvent){event.preventDefault();setBusy(true);setMessage("");try{await api.post("/categories",{name,slug,description:description||undefined},true);setName("");setSlug("");setDescription("");await load();setMessage("Category created.")}catch(e){setMessage(e instanceof Error?e.message:"Unable to create category")}finally{setBusy(false)}}
 const visible=rows.filter(c=>c.name.toLowerCase().includes(search.toLowerCase()));
 return <PermissionGate permissions={["category:create","category:update"]}><main className="admin-shell"><AdminSidebar/><section className="admin-content"><header className="admin-topbar"><span>Management / Categories</span><Link href="/">View storefront ↗</Link></header><div className="admin-heading"><p className="eyebrow">CATALOGUE STRUCTURE</p><h1>Categories.</h1><p>View categories and create new catalogue groups.</p></div>
 <form className="admin-panel-form" onSubmit={create}><h2>Create category</h2><div className="admin-panel-fields"><input aria-label="Category name" onChange={e=>setName(e.target.value)} placeholder="Category name" required value={name}/><input aria-label="Category slug" onChange={e=>setSlug(e.target.value)} placeholder="category-slug" required value={slug}/><input aria-label="Category description" onChange={e=>setDescription(e.target.value)} placeholder="Description" value={description}/><button className="admin-filter admin-filter-active" disabled={busy} type="submit">{busy?"Saving…":"Create category"}</button></div></form>
 <div className="admin-toolbar"><input aria-label="Search categories" onChange={e=>setSearch(e.target.value)} placeholder="Search categories..." value={search}/><span className="admin-record-count">{visible.length} categories</span></div>
 <div className="admin-category-grid">{visible.map(c=><article className="admin-category-card" key={c.id}><div><strong>{c.name}</strong><small>/{c.slug}</small><p>{c.description}</p></div><span className={c.isActive?"admin-state admin-state-active":"admin-state admin-state-muted"}>{c.isActive?"Active":"Inactive"}</span></article>)}</div>
 {message&&<p aria-live="polite" className="admin-data-note">{message}</p>}
 </section></main></PermissionGate>;
}
