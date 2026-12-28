import Link from "next/link";
import { notFound } from "next/navigation";
import { StorefrontHeader } from "@/components/storefront-header";
import { AddToCartButton } from "@/components/catalog/add-to-cart-button";
import { RelatedProducts } from "@/components/catalog/catalog-browser";
import { formatPrice, getProduct, products } from "@/lib/catalog-data";
import { Button } from "@/components/ui/button";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  return (
    <main className="catalog-page">
      <StorefrontHeader />
      <div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/products">Products</Link><span>/</span><Link href={`/categories/${product.categorySlug}`}>{product.categoryName}</Link><span>/</span><span>{product.name}</span></div>
      <section className="product-detail">
        <div className={`product-detail-visual product-visual--${product.tone}`}><span aria-hidden="true" className="product-symbol">{product.symbol}</span></div>
        <div className="product-detail-copy">
          <p className="eyebrow">{product.categoryName.toUpperCase()}</p>
          <h1>{product.name}</h1>
          <p className="product-detail-brand">Designed by {product.brand}</p>
          <div className="product-detail-price"><strong>{formatPrice(product.price)}</strong>{product.originalPrice && <del>{formatPrice(product.originalPrice)}</del>}</div>
          <p className="product-detail-description">{product.description}</p>
          <p className={product.stock > 0 ? "product-detail-stock" : "product-detail-stock product-detail-stock--out"}>{product.stock > 0 ? `In stock · ${product.stock} available` : "Currently out of stock"}</p>
          <div className="product-detail-actions">
            <AddToCartButton product={product} />
            <Button href="/cart" size="lg" variant="secondary">View bag</Button>
            <Button href="/products" size="lg" variant="ghost">Continue browsing</Button>
          </div>
          <p className="product-detail-note">Your bag is saved in this browser for this UI phase. Live cart and stock validation will be connected to the authenticated API in the integration phase.</p>
        </div>
      </section>
      <RelatedProducts current={product} />
    </main>
  );
}
