import Link from "next/link";
import { StorefrontHeader } from "@/components/storefront-header";
import { CatalogBrowser } from "@/components/catalog/catalog-browser";

export default function ProductsPage() {
  return (
    <main className="catalog-page">
      <StorefrontHeader />
      <div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><span>All products</span></div>
      <section className="catalog-intro">
        <p className="eyebrow"><span className="eyebrow-dot" /> THE NORTHSTAR EDIT</p>
        <h1>Find something lovely.</h1>
        <p>Explore useful, thoughtful pieces for your everyday. Take your time — the good things are worth finding.</p>
      </section>
      <CatalogBrowser />
    </main>
  );
}
