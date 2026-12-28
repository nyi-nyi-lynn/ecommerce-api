"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { products } from "@/lib/catalog-data";

export default function AdminInventoryPage() {
  const [threshold, setThreshold] = useState(5);
  const [search, setSearch] = useState("");
  const rows = useMemo(() => products.filter((product) => product.name.toLowerCase().includes(search.toLowerCase())), [search]);
  const lowStock = products.filter((product) => product.stock > 0 && product.stock <= threshold).length;
  const outOfStock = products.filter((product) => product.stock === 0).length;
  return <main className="admin-shell"><AdminSidebar /><section className="admin-content">
    <header className="admin-topbar"><span>Management / Inventory</span><Link href="/">View storefront ↗</Link></header>
    <div className="admin-heading"><p className="eyebrow">STOCK CONTROL</p><h1>Inventory.</h1><p>Monitor availability and identify products that need replenishment.</p></div>
    <div className="admin-metric-grid admin-metric-grid-three"><article className="admin-metric-card"><div><span>Tracked products</span><b>◇</b></div><strong>{products.length}</strong><small>Local catalogue preview</small></article><article className="admin-metric-card"><div><span>Low stock</span><b>!</b></div><strong>{lowStock}</strong><small>1 to {threshold} units remaining</small></article><article className="admin-metric-card"><div><span>Out of stock</span><b>○</b></div><strong>{outOfStock}</strong><small>Zero available units</small></article></div>
    <div className="admin-toolbar"><input aria-label="Search inventory" onChange={(event) => setSearch(event.target.value)} placeholder="Search products..." value={search} /><label className="admin-threshold">Low stock threshold <input max={100} min={1} onChange={(event) => setThreshold(Number(event.target.value) || 1)} type="number" value={threshold} /></label></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>SKU</th><th>AVAILABLE</th><th>STOCK HEALTH</th></tr></thead><tbody>{rows.map((product) => <tr key={product.id}><td><strong>{product.name}</strong><small>{product.categoryName}</small></td><td>{product.id.toUpperCase()}</td><td><strong>{product.stock}</strong></td><td><span className={product.stock === 0 ? "admin-state admin-state-danger" : product.stock <= threshold ? "admin-state admin-state-warning" : "admin-state admin-state-active"}>{product.stock === 0 ? "Out of stock" : product.stock <= threshold ? "Low stock" : "Healthy"}</span></td></tr>)}</tbody></table></div>
    <p className="admin-data-note">Preview only. Stock changes must be submitted through POST /api/stock/products/:productId/adjustments or /initialize and require stock:update. This page does not modify inventory.</p>
  </section></main>;
}
