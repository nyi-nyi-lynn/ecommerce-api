"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { categories, formatPrice, products, type Product } from "@/lib/catalog-data";
import { ProductCard } from "@/components/catalog/product-card";

type SortOption = "featured" | "price-asc" | "price-desc" | "name";

export function CatalogBrowser({ initialCategory }: { initialCategory?: string }) {
  const [category, setCategory] = useState(initialCategory ?? "all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("featured");
  const [discountOnly, setDiscountOnly] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    const min = minPrice === "" ? undefined : Number(minPrice);
    const max = maxPrice === "" ? undefined : Number(maxPrice);
    const filtered = products.filter((product) => {
      const matchesCategory = category === "all" || product.categorySlug === category;
      const matchesSearch = !term || [product.name, product.brand, product.categoryName].some((value) => value.toLowerCase().includes(term));
      const matchesDiscount = !discountOnly || product.originalPrice !== null;
      const matchesMin = min === undefined || (Number.isFinite(min) && product.price >= min);
      const matchesMax = max === undefined || (Number.isFinite(max) && product.price <= max);
      return matchesCategory && matchesSearch && matchesDiscount && matchesMin && matchesMax;
    });
    if (sort === "price-asc") filtered.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") filtered.sort((a, b) => b.price - a.price);
    if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
    return filtered;
  }, [category, search, sort, discountOnly, minPrice, maxPrice]);

  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageProducts = visibleProducts.slice((safePage - 1) * pageSize, safePage * pageSize);

  function resetFilters() {
    setCategory("all");
    setSearch("");
    setSort("featured");
    setDiscountOnly(false);
    setMinPrice("");
    setMaxPrice("");
    setPage(1);
  }

  function changeCategory(next: string) {
    setCategory(next);
    setPage(1);
  }

  return (
    <div className="catalog-layout">
      <aside aria-label="Product filters" className="catalog-sidebar">
        <div className="catalog-filter-heading"><h2>Refine by</h2><button onClick={resetFilters} type="button">Clear all</button></div>
        <section className="filter-section">
          <h3>Categories</h3>
          <div className="category-filter-list">
            <button aria-pressed={category === "all"} className={category === "all" ? "filter-category filter-category--active" : "filter-category"} onClick={() => changeCategory("all")} type="button"><span>All products</span><span>{products.length}</span></button>
            {categories.map((item) => (
              <button aria-pressed={category === item.slug} className={category === item.slug ? "filter-category filter-category--active" : "filter-category"} key={item.id} onClick={() => changeCategory(item.slug)} type="button">
                <span>{item.name}</span><span>{products.filter((product) => product.categorySlug === item.slug).length}</span>
              </button>
            ))}
          </div>
        </section>
        <section className="filter-section">
          <h3>Price range</h3>
          <div className="price-filter-inputs">
            <label><span>Min (Ks)</span><input aria-label="Minimum price" min="0" onChange={(event) => { setMinPrice(event.target.value); setPage(1); }} placeholder="0" type="number" value={minPrice} /></label>
            <label><span>Max (Ks)</span><input aria-label="Maximum price" min="0" onChange={(event) => { setMaxPrice(event.target.value); setPage(1); }} placeholder="Any" type="number" value={maxPrice} /></label>
          </div>
          {minPrice && maxPrice && Number(minPrice) > Number(maxPrice) && <p className="filter-error">Minimum price must be lower than maximum.</p>}
        </section>
        <section className="filter-section">
          <label className="discount-filter"><input checked={discountOnly} onChange={(event) => { setDiscountOnly(event.target.checked); setPage(1); }} type="checkbox" /><span>On sale only</span></label>
        </section>
      </aside>

      <section aria-label="Product results" className="catalog-results">
        <div className="catalog-toolbar">
          <label className="catalog-search"><span aria-hidden="true">⌕</span><input aria-label="Search products" onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search products, brands..." type="search" value={search} /></label>
          <label className="catalog-sort"><span>Sort by</span><select onChange={(event) => { setSort(event.target.value as SortOption); setPage(1); }} value={sort}><option value="featured">Featured</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name">Name: A to Z</option></select></label>
        </div>
        <div className="catalog-result-meta"><p><strong>{visibleProducts.length}</strong> items to discover</p>{category !== "all" && <button onClick={() => changeCategory("all")} type="button">Clear category ×</button>}</div>
        {pageProducts.length > 0 ? (
          <div className="product-grid">{pageProducts.map((product: Product) => <ProductCard key={product.id} product={product} />)}</div>
        ) : (
          <div className="catalog-empty"><span>⌕</span><h2>No matches just yet.</h2><p>Try another search or clear a filter to see more of the collection.</p><button onClick={resetFilters} type="button">Clear all filters</button></div>
        )}
        {pageCount > 1 && (
          <nav aria-label="Product pages" className="pagination">
            <button disabled={safePage === 1} onClick={() => setPage((current) => current - 1)} type="button">← Previous</button>
            <span>Page {safePage} of {pageCount}</span>
            <button disabled={safePage === pageCount} onClick={() => setPage((current) => current + 1)} type="button">Next →</button>
          </nav>
        )}
      </section>
    </div>
  );
}

export function CategoryStrip() {
  return (
    <section aria-label="Shop by category" className="category-strip">
      {categories.map((category) => (
        <Link className="category-tile" href={`/categories/${category.slug}`} key={category.id}>
          <span className={`category-tile__symbol category-tile__symbol--${category.tone}`}>{category.symbol}</span>
          <span><strong>{category.name}</strong><small>{category.description}</small></span>
          <span aria-hidden="true" className="category-tile__arrow">↗</span>
        </Link>
      ))}
    </section>
  );
}

export function RelatedProducts({ current }: { current: Product }) {
  const related = products.filter((product) => product.categorySlug === current.categorySlug && product.id !== current.id).slice(0, 4);
  const fallback = products.filter((product) => product.id !== current.id).slice(0, 4);
  const items = related.length >= 2 ? related : fallback;
  return <section className="related-products"><div className="section-heading"><div><p className="eyebrow">KEEP EXPLORING</p><h2>You might also like.</h2></div><Link href="/products">View all products ↗</Link></div><div className="product-grid">{items.map((product) => <ProductCard key={product.id} product={product} />)}</div></section>;
}
