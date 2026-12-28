"use client";
import Link from "next/link";
import { useCatalog } from "@/lib/catalog-data";
import { formatPrice } from "@/lib/catalog-data";
import { StorefrontHeader } from "@/components/storefront-header";
import { AddToCartButton } from "@/components/catalog/add-to-cart-button";
import { RelatedProducts } from "@/components/catalog/catalog-browser";
import { Button } from "@/components/ui/button";
export function ProductDetailClient({slug}:{slug:string}){
 const {products,loading,error}=useCatalog();const product=products.find(p=>p.slug===slug);
 if(loading)return <main className="catalog-page"><StorefrontHeader/><p className="catalog-empty">Loading product…</p></main>;
 if(error||!product)return <main className="catalog-page"><StorefrontHeader/><section className="order-not-found"><h1>Product not found.</h1><p>{error||"This product may be unavailable."}</p><Link href="/products">Back to products</Link></section></main>;
 return <main className="catalog-page"><StorefrontHeader/><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/products">Products</Link><span>/</span><Link href={`/categories/${product.categorySlug}`}>{product.categoryName}</Link><span>/</span><span>{product.name}</span></div>
 <section className="product-detail"><div className={`product-detail-visual product-visual--${product.tone}`}>{product.imageUrl?<img alt={product.name} src={product.imageUrl}/>:<span aria-hidden="true" className="product-symbol">{product.symbol}</span>}</div><div className="product-detail-copy"><p className="eyebrow">{product.categoryName.toUpperCase()}</p><h1>{product.name}</h1><p className="product-detail-brand">Designed by {product.brand}</p><div className="product-detail-price"><strong>{formatPrice(product.price)}</strong>{product.originalPrice&&<del>{formatPrice(product.originalPrice)}</del>}</div><p className="product-detail-description">{product.description}</p><p className={product.stock>0?"product-detail-stock":"product-detail-stock product-detail-stock--out"}>{product.stock>0?`In stock · ${product.stock} available`:"Currently out of stock"}</p><div className="product-detail-actions"><AddToCartButton product={product}/><Button href="/cart" size="lg" variant="secondary">View bag</Button><Button href="/products" size="lg" variant="ghost">Continue browsing</Button></div></div></section><RelatedProducts current={product}/></main>;
}
