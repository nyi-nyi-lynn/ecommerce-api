"use client";
import Link from "next/link";
import {useEffect,useState,type FormEvent} from "react";
import {StorefrontHeader} from "@/components/storefront-header";
import {AuthGuard} from "@/components/auth/auth-guard";
import {useAuth} from "@/lib/auth-context";
import {api} from "@/lib/api-client";
export default function ProfilePage(){
 const {user,refreshProfile}=useAuth();const [name,setName]=useState("");const [phone,setPhone]=useState("");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 useEffect(()=>{if(user){setName(user.name);setPhone(user.phone??"")}},[user]);
 async function save(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");try{await api.patch("/users/me",{name,phone:phone||null},true);await refreshProfile();setMessage("Profile updated.")}catch(err){setMessage(err instanceof Error?err.message:"Unable to update profile")}finally{setBusy(false)}}
 return <AuthGuard><main className="catalog-page"><StorefrontHeader/><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><span>My profile</span></div><section className="profile-page"><p className="eyebrow">YOUR ACCOUNT</p><h1>Profile details.</h1><form className="admin-panel-form" onSubmit={save}><label className="checkout-field"><span>Name</span><input maxLength={100} onChange={e=>setName(e.target.value)} required value={name}/></label><label className="checkout-field"><span>Email</span><input disabled value={user?.email??""}/></label><label className="checkout-field"><span>Phone</span><input maxLength={30} onChange={e=>setPhone(e.target.value)} value={phone}/></label><button className="admin-filter admin-filter-active" disabled={busy} type="submit">{busy?"Saving…":"Save profile"}</button></form>{message&&<p aria-live="polite" className="admin-data-note">{message}</p>}<Link href="/orders">View my orders →</Link></section></main></AuthGuard>
}
