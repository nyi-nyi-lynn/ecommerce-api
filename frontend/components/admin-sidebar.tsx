"use client";

import Link from "next/link";
import { useState } from "react";

const modules = [
  { name: "Products", href: "/admin/products", icon: "P" },
  { name: "Orders", href: "/admin/orders", icon: "O" },
  { name: "Inventory", href: "/admin/inventory", icon: "I" },
  { name: "Content", href: "/admin/content", icon: "C" },
];

export function AdminSidebar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <div className="admin-mobile-bar">
        <Link className="admin-brand" href="/">northstar<span>.</span></Link>
        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close admin navigation" : "Open admin navigation"}
          className="menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          <span /><span />
        </button>
      </div>
      {menuOpen && <button aria-label="Close navigation overlay" className="admin-nav-backdrop" onClick={() => setMenuOpen(false)} type="button" />}
      <aside className={`admin-sidebar ${menuOpen ? "admin-sidebar--open" : ""}`}>
        <Link className="admin-brand" href="/">northstar<span>.</span></Link>
        <p className="sidebar-label">WORKSPACE</p>
        <Link className="sidebar-link sidebar-link-active" href="/admin" onClick={() => setMenuOpen(false)}><span>▦</span> Overview</Link>
        <p className="sidebar-label sidebar-label-spaced">MANAGEMENT</p>
        {modules.map((module) => (
          <Link className="sidebar-link" href={module.href} key={module.name} onClick={() => setMenuOpen(false)}>
            <span>{module.icon}</span>{module.name}
          </Link>
        ))}
        <div className="sidebar-bottom">
          <span className="avatar">A</span>
          <span><strong>Admin workspace</strong><small>Store management</small></span>
        </div>
      </aside>
    </>
  );
}
