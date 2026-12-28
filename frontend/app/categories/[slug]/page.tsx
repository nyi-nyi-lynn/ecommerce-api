import Link from "next/link";
import { notFound } from "next/navigation";
import { StorefrontHeader } from "@/components/storefront-header";
import { CatalogBrowser } from "@/components/catalog/catalog-browser";
import { categories, getCategory } from "@/lib/catalog-data";

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();

  return (
    <main className="catalog-page">
      <StorefrontHeader />
      <div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/products">Products</Link><span>/</span><span>{category.name}</span></div>
      <section className="category-hero">
        <div><p className="eyebrow"><span className="eyebrow-dot" /> SHOP BY CATEGORY</p><h1>{category.name}</h1><p>{category.description}</p></div>
        <span aria-hidden="true" className={`category-hero-symbol category-tile__symbol--${category.tone}`}>{category.symbol}</span>
      </section>
      <CatalogBrowser initialCategory={category.slug} />
    </main>
  );
}
