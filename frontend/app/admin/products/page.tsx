"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { formatPrice, products } from "@/lib/catalog-data";

export default function AdminProductsPage() {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const rows = useMemo(() => products.filter((product) => product.name.toLowerCase().includes(search.toLowerCase()) && (activeFilter === "all" || (activeFilter === "active" ? product.stock > 0 : product.stock === 0))), [search, activeFilter]);
  return <main className="admin-shell"><AdminSidebar /><section className="admin-content">
    <header className="admin-topbar"><span>Management / Products</span><Link href="/">View storefront ↗</Link></header>
    <div className="admin-heading"><p className="eyebrow">CATALOGUE MANAGEMENT</p><h1>Products.</h1><p>Review product information, pricing and availability.</p></div>
    <div className="admin-toolbar admin-products-toolbar"><input aria-label="Search products" onChange={(event) => setSearch(event.target.value)} placeholder="Search products..." value={search} /><div className="admin-filter-row"><button aria-pressed={activeFilter === "all"} className={activeFilter === "all" ? "admin-filter admin-filter-active" : "admin-filter"} onClick={() => setActiveFilter("all")} type="button">All</button><button aria-pressed={activeFilter === "active"} className={activeFilter === "active" ? "admin-filter admin-filter-active" : "admin-filter"} onClick={() => setActiveFilter("active")} type="button">In stock</button><button aria-pressed={activeFilter === "out"} className={activeFilter === "out" ? "admin-filter admin-filter-active" : "admin-filter"} onClick={() => setActiveFilter("out")} type="button">Out of stock</button></div></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>SKU</th><th>PRICE</th><th>STOCK</th><th>STATUS</th></tr></thead><tbody>{rows.map((product) => <tr key={product.id}><td><div className="admin-product-cell"><span className={`admin-product-symbol product-visual--${product.tone}`}>{product.symbol}</span><span><strong>{product.name}</strong><small>{product.brand}</small></span></div></td><td>{product.categoryName}</td><td>{product.id.toUpperCase()}</td><td><strong>{formatPrice(product.price)}</strong></td><td>{product.stock}</td><td><span className={product.stock > 0 ? "admin-state admin-state-active" : "admin-state admin-state-muted"}>{product.stock > 0 ? "In stock" : "Out of stock"}</span></td></tr>)}</tbody></table></div>
    <p className="admin-data-note">Catalogue preview data. Backend product management uses GET /api/products/admin, POST /api/products and PATCH /api/products/:id with product:create / product:update permissions.</p>
  </section></main>;
}
