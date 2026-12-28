import Link from "next/link";
import type { Product } from "@/lib/catalog-data";
import { formatPrice } from "@/lib/catalog-data";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <Link aria-label={`View ${product.name}`} className={`product-visual product-visual--${product.tone}`} href={`/products/${product.slug}`}>
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <span aria-hidden="true" className="product-symbol">{product.symbol}</span>
        <span className="product-visual-caption">{product.brand}</span>
      </Link>
      <div className="product-card__body">
        <p className="product-category">{product.categoryName}</p>
        <Link className="product-name" href={`/products/${product.slug}`}>{product.name}</Link>
        <div className="product-price-row">
          <strong>{formatPrice(product.price)}</strong>
          {product.originalPrice && <del>{formatPrice(product.originalPrice)}</del>}
        </div>
        {product.stock === 0 && <span className="product-stock product-stock--out">Out of stock</span>}
      </div>
    </article>
  );
}
