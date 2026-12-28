"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";

const documents = [
  { key: "home", title: "Home page", status: "PUBLISHED", updated: "Recently updated", sections: 5 },
  { key: "about", title: "About us", status: "DRAFT", updated: "Draft preview", sections: 3 },
  { key: "contact", title: "Contact", status: "PUBLISHED", updated: "Recently updated", sections: 2 },
];

export default function AdminContentPage() {
  const [filter, setFilter] = useState("ALL");
  const visible = documents.filter((document) => filter === "ALL" || document.status === filter);
  return <main className="admin-shell"><AdminSidebar /><section className="admin-content">
    <header className="admin-topbar"><span>Management / Content</span><Link href="/">View storefront ↗</Link></header>
    <div className="admin-heading"><p className="eyebrow">STOREFRONT CMS</p><h1>Content.</h1><p>Manage page documents, publication state and storefront sections.</p></div>
    <div className="admin-toolbar"><div className="admin-filter-row">{["ALL", "PUBLISHED", "DRAFT"].map((item) => <button aria-pressed={filter === item} className={filter === item ? "admin-filter admin-filter-active" : "admin-filter"} key={item} onClick={() => setFilter(item)} type="button">{item === "ALL" ? "All pages" : item}</button>)}</div><span className="admin-record-count">{visible.length} preview pages</span></div>
    <div className="admin-cms-list">{visible.map((document) => <article className="admin-cms-card" key={document.key}><span className="admin-cms-icon">▤</span><div className="admin-cms-copy"><strong>{document.title}</strong><small>/{document.key} · {document.sections} sections · {document.updated}</small></div><span className={document.status === "PUBLISHED" ? "admin-state admin-state-active" : "admin-state admin-state-warning"}>{document.status}</span><span className="admin-cms-action">Manage ↗</span></article>)}</div>
    <div className="admin-dashboard-note"><strong>Public page visibility</strong><span>Published CMS pages are publicly readable without login. The admin workspace uses the protected /api/cms endpoints and cms:read / cms:create / cms:update permissions. CMS read access is not a public storefront permission.</span></div>
    <p className="admin-data-note">CMS sample documents only. Live document editing, section management, image uploads and publish actions will be connected to the CMS API in the integration phase.</p>
  </section></main>;
}
