import Link from "next/link";
import { AdminSidebar } from "@/components/admin-sidebar";

const metrics = [
  { label: "Total revenue", value: "—", detail: "Paid, non-cancelled orders", icon: "↗" },
  { label: "Total orders", value: "—", detail: "All order statuses", icon: "▤" },
  { label: "Customers", value: "—", detail: "Registered customers", icon: "◎" },
  { label: "Products", value: "—", detail: "Active and inactive", icon: "◇" },
];
const shortcuts = [
  { title: "Review orders", detail: "Check new purchases and fulfillment progress.", href: "/admin/orders", icon: "O" },
  { title: "Manage products", detail: "Update catalogue details and availability.", href: "/admin/products", icon: "P" },
  { title: "Check inventory", detail: "Review stock levels and movement history.", href: "/admin/inventory", icon: "I" },
  { title: "Edit storefront content", detail: "Manage CMS pages and publication status.", href: "/admin/content", icon: "C" },
];

export default function AdminHomePage() {
  return <main className="admin-shell"><AdminSidebar /><section className="admin-content">
    <header className="admin-topbar"><span>Workspace / Overview</span><Link href="/">View storefront ↗</Link></header>
    <div className="admin-heading admin-heading-wide"><div><p className="eyebrow">NORTHSTAR WORKSPACE</p><h1>Good things start here.</h1><p>Your store at a glance. Live metrics will appear when the dashboard API is connected.</p></div><span className="admin-preview-label">API CONNECTION PENDING</span></div>
    <div className="admin-metric-grid">{metrics.map((metric) => <article className="admin-metric-card" key={metric.label}><div><span>{metric.label}</span><b>{metric.icon}</b></div><strong>{metric.value}</strong><small>{metric.detail}</small></article>)}</div>
    <div className="admin-section-heading"><div><p className="eyebrow">QUICK ACCESS</p><h2>Your workspace</h2></div></div>
    <div className="admin-shortcut-grid">{shortcuts.map((item) => <Link className="admin-shortcut-card" href={item.href} key={item.href}><span className="admin-shortcut-icon">{item.icon}</span><span><strong>{item.title}</strong><small>{item.detail}</small></span><b>↗</b></Link>)}</div>
    <div className="admin-dashboard-note"><strong>Revenue definition</strong><span>The backend dashboard calculates revenue from orders marked PAID and excludes CANCELLED orders. Revenue is not calculated from order creation alone.</span></div>
    <p className="admin-footnote">ADMIN UI FOUNDATION · CONNECTED DATA WILL REPLACE THESE PLACEHOLDERS IN THE API INTEGRATION PHASE</p>
  </section></main>;
}
