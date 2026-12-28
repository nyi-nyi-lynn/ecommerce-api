import Link from "next/link";

const modules = [
  { name: "Products", description: "Catalog, pricing and product visibility", icon: "P" },
  { name: "Orders", description: "Order review and fulfillment", icon: "O" },
  { name: "Inventory", description: "Stock levels and movements", icon: "I" },
  { name: "Content", description: "Storefront pages and site content", icon: "C" },
];

export default function AdminHomePage() {
  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/">northstar<span>.</span></Link>
        <p className="sidebar-label">WORKSPACE</p>
        <span className="sidebar-link sidebar-link-active"><span>▦</span> Overview</span>
        <p className="sidebar-label sidebar-label-spaced">MANAGEMENT</p>
        {modules.map((module) => (
          <span className="sidebar-link" key={module.name}><span>{module.icon}</span>{module.name}</span>
        ))}
        <div className="sidebar-bottom"><span className="avatar">A</span><span><strong>Admin workspace</strong><small>Store management</small></span></div>
      </aside>

      <section className="admin-content">
        <header className="admin-topbar"><span>Workspace / Overview</span><Link href="/">View storefront ↗</Link></header>
        <div className="admin-heading">
          <p className="eyebrow">MONDAY, YOUR WORKSPACE</p>
          <h1>Good things start here.</h1>
          <p>Your store overview will live here. Choose a workspace to get started.</p>
        </div>
        <div className="admin-grid">
          {modules.map((module) => (
            <article className="admin-module" key={module.name}>
              <span className="module-icon">{module.icon}</span>
              <h2>{module.name}</h2>
              <p>{module.description}</p>
              <span className="module-arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
        <p className="admin-footnote">UI FOUNDATION · API CONNECTIONS WILL BE ADDED IN A LATER PHASE</p>
      </section>
    </main>
  );
}
