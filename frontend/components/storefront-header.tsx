"use client";
import Link from "next/link";
import {useState} from "react";
import {useCart} from "@/lib/cart-store";
import {useAuth} from "@/lib/auth-context";
export function StorefrontHeader(){
 const [menuOpen,setMenuOpen]=useState(false);const {itemCount,hydrated}=useCart();const {user,logout}=useAuth();
 const links=[{href:"/products",label:"Shop all"},{href:"/categories/electronics",label:"Categories"},{href:"/orders",label:"My orders"},{href:"/#about",label:"Our approach"}];
 return <header className="site-header"><Link aria-label="Northstar Store home" className="wordmark" href="/">northstar<span>.</span></Link><nav aria-label="Main navigation" className={`main-nav ${menuOpen?"main-nav--open":""}`} id="storefront-navigation">{links.map(l=><Link href={l.href} key={l.href} onClick={()=>setMenuOpen(false)}>{l.label}</Link>)}</nav>
 <div className="header-actions"><Link aria-label={`Shopping bag, ${hydrated?itemCount:0} items`} className="header-action cart-header-link" href="/cart">Bag <span>↗</span>{hydrated&&itemCount>0&&<span className="cart-count">{itemCount}</span>}</Link>{user?<><span className="header-action">{user.name.split(" ")[0]}</span><button className="header-action" onClick={()=>void logout()} type="button">Sign out</button>{user.role!=="CUSTOMER"&&<Link className="header-action header-admin-action" href="/admin">Admin ↗</Link>}</>:<Link className="header-action" href="/login">Sign in ↗</Link>}<button aria-controls="storefront-navigation" aria-expanded={menuOpen} aria-label={menuOpen?"Close navigation menu":"Open navigation menu"} className="menu-toggle" onClick={()=>setMenuOpen(v=>!v)} type="button"><span/><span/></button></div></header>
}
