"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { categories } from "@/lib/catalog-data";

export default function AdminCategoriesPage() {
  const [search, setSearch] = useState("");
  const filtered = categories.filter((category) => category.name.toLowerCase().includes(search.toLowerCase()));
  return <main className="admin-shell"><AdminSidebar /><section className="admin-content">
    <header className="admin-topbar"><span>Management / Categories</span><Link href="/">View storefront ↗</Link></header>
    <div className="admin-heading"><p className="eyebrow">CATALOGUE STRUCTURE</p><h1>Categories.</h1><p>Organise products into clear storefront collections.</p></div>
    <div className="admin-toolbar"><input aria-label="Search categories" onChange={(event) => setSearch(event.target.value)} placeholder="Search categories..." value={search} /><span className="admin-record-count">{filtered.length} preview categories</span></div>
    <div className="admin-category-grid">{filtered.map((category) => <article className="admin-category-card" key={category.id}><span className={`admin-category-symbol product-visual--${category.tone}`}>{category.symbol}</span><div><strong>{category.name}</strong><small>/{category.slug}</small><p>{category.description}</p></div><span className="admin-state admin-state-active">Preview</span></article>)}</div>
    <p className="admin-data-note">Category preview data. Backend supports GET /api/categories, POST /api/categories, PATCH /api/categories/:id and DELETE /api/categories/:id with category:create, category:update and category:delete permissions.</p>
  </section></main>;
}
