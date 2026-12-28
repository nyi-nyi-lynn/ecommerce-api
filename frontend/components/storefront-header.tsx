"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart-store";

const links = [
  { href: "/products", label: "Shop all" },
  { href: "/orders", label: "My orders" },
  { href: "/categories/electronics", label: "Categories" },
  { href: "/#about", label: "Our approach" },
];

export function StorefrontHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { itemCount, hydrated } = useCart();

  return (
    <header className="site-header">
      <Link aria-label="Northstar Store home" className="wordmark" href="/">northstar<span>.</span></Link>
      <nav aria-label="Main navigation" className={`main-nav ${menuOpen ? "main-nav--open" : ""}`} id="storefront-navigation">
        {links.map((link) => (
          <Link href={link.href} key={link.href} onClick={() => setMenuOpen(false)}>{link.label}</Link>
        ))}
      </nav>
      <div className="header-actions">
        <Link aria-label={`Shopping bag, ${hydrated ? itemCount : 0} items`} className="header-action cart-header-link" href="/cart">
          Bag <span aria-hidden="true">↗</span>{hydrated && itemCount > 0 && <span className="cart-count">{itemCount}</span>}
        </Link>
        <Link className="header-action" href="/login">Sign in <span aria-hidden="true">↗</span></Link>
        <Link className="header-action header-admin-action" href="/admin">Admin <span aria-hidden="true">↗</span></Link>
        <button aria-controls="storefront-navigation" aria-expanded={menuOpen} aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} className="menu-toggle" onClick={() => setMenuOpen((open) => !open)} type="button"><span /><span /></button>
      </div>
    </header>
  );
}
