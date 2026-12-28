"use client";

import Link from "next/link";
import { StorefrontHeader } from "@/components/storefront-header";
import { useCatalog } from "@/lib/catalog-data";

export default function CategoriesPage() {
  const { categories, loading, error, refresh } = useCatalog();

  return (
    <main className="catalog-page">
      <StorefrontHeader />
      <div className="catalog-breadcrumb">
        <Link href="/">Home</Link><span>/</span><span>Categories</span>
      </div>
      <section className="catalog-intro">
        <p className="eyebrow">SHOP BY CATEGORY</p>
        <h1>Explore categories.</h1>
        <p>Browse the collection by category and find what you need.</p>
      </section>
      {loading ? (
        <p className="catalog-empty">Loading categories…</p>
      ) : error && categories.length === 0 ? (
        <section className="catalog-empty">
          <h2>Unable to load categories.</h2>
          <p>{error}</p>
          <button className="admin-filter" onClick={() => void refresh()} type="button">Try again</button>
        </section>
      ) : categories.length === 0 ? (
        <section className="catalog-empty">
          <h2>No categories available.</h2>
          <p>There are currently no active categories to display.</p>
          <Link href="/products">Browse products</Link>
        </section>
      ) : (
        <section aria-label="All categories" className="category-strip">
          {categories.map((category) => (
            <Link className="category-tile" href={`/categories/${encodeURIComponent(category.slug)}`} key={category.id}>
              <span className={`category-tile__symbol category-tile__symbol--${category.tone}`}>{category.symbol}</span>
              <span><strong>{category.name}</strong><small>{category.description}</small></span>
              <span aria-hidden="true" className="category-tile__arrow">↗</span>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
