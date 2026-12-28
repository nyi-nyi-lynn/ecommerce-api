import Link from "next/link";
import { AdminSidebar } from "@/components/admin-sidebar";
import { Card } from "@/components/ui/card";

const modules = [
  { name: "Products", description: "Catalog, pricing and product visibility", icon: "P", href: "/admin/products" },
  { name: "Orders", description: "Order review and fulfillment", icon: "O", href: "/admin/orders" },
  { name: "Inventory", description: "Stock levels and movements", icon: "I", href: "/admin/inventory" },
  { name: "Content", description: "Storefront pages and site content", icon: "C", href: "/admin/content" },
];

export default function AdminHomePage() {
  return (
    <main className="admin-shell">
      <AdminSidebar />
      <section className="admin-content">
        <header className="admin-topbar"><span>Workspace / Overview</span><Link href="/">View storefront ↗</Link></header>
        <div className="admin-heading">
          <p className="eyebrow">MONDAY, YOUR WORKSPACE</p>
          <h1>Good things start here.</h1>
          <p>Your store overview will live here. Choose a workspace to get started.</p>
        </div>
        <div className="admin-grid">
          {modules.map((module) => (
            <Card className="admin-module" key={module.name}>
              <span className="module-icon">{module.icon}</span>
              <h2>{module.name}</h2>
              <p>{module.description}</p>
              <Link aria-label={`Open ${module.name}`} className="module-arrow" href={module.href}>↗</Link>
            </Card>
          ))}
        </div>
        <p className="admin-footnote">UI FOUNDATION · API CONNECTIONS WILL BE ADDED IN A LATER PHASE</p>
      </section>
    </main>
  );
}
