"use client";
import Link from "next/link";
import {useParams} from "next/navigation";
import {useCatalog} from "@/lib/catalog-data";
import {StorefrontHeader} from "@/components/storefront-header";
import {CatalogBrowser} from "@/components/catalog/catalog-browser";
export default function CategoryPage(){
 const params=useParams<{slug:string}>();const {categories,loading,error}=useCatalog();const requestedSlug=decodeURIComponent(params.slug??"").trim().toLowerCase();const category=categories.find(c=>c.slug.trim().toLowerCase()===requestedSlug);
 if(loading)return <main className="catalog-page"><StorefrontHeader/><p>Loading category…</p></main>;
 if(error&&!categories.length)return <main className="catalog-page"><StorefrontHeader/><section className="order-not-found"><h1>Unable to load categories.</h1><p>{error}</p><Link href="/products">Browse products</Link></section></main>;
 if(!category)return <main className="catalog-page"><StorefrontHeader/><section className="order-not-found"><h1>Category not found.</h1><p>No active category matches “{params.slug}”. Check the category slug or return to the catalogue.</p><Link href="/products">Browse products</Link></section></main>;
 return <main className="catalog-page"><StorefrontHeader/><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/products">Products</Link><span>/</span><span>{category.name}</span></div><section className="category-hero"><div><p className="eyebrow">SHOP BY CATEGORY</p><h1>{category.name}</h1><p>{category.description}</p></div><span aria-hidden="true" className="category-hero-symbol">{category.symbol}</span></section><CatalogBrowser initialCategory={category.slug}/></main>
}
