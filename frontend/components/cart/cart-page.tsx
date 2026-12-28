"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-store";
import { formatPrice, products } from "@/lib/catalog-data";
import { Button } from "@/components/ui/button";

export function CartPageContent() {
  const { lines, subtotal, hydrated, updateQuantity, removeItem, clearCart } = useCart();

  if (!hydrated) return <div className="cart-loading" aria-live="polite">Loading your bag…</div>;

  if (lines.length === 0) {
    return (
      <section className="cart-empty">
        <span aria-hidden="true">◌</span>
        <p className="eyebrow">YOUR NORTHSTAR BAG</p>
        <h1>Nothing here just yet.</h1>
        <p>When something catches your eye, add it to your bag and it will be waiting here.</p>
        <Button href="/products" size="lg">Explore the collection</Button>
      </section>
    );
  }

  return (
    <div className="cart-layout">
      <section className="cart-items" aria-label="Shopping bag items">
        <div className="cart-section-heading"><div><p className="eyebrow">YOUR SELECTION</p><h1>Your shopping bag.</h1></div><button onClick={clearCart} type="button">Clear bag</button></div>
        {lines.map((line) => {
          const product = products.find((item) => item.slug === line.productSlug);
          if (!product) return null;
          return (
            <article className="cart-line" key={product.slug}>
              <Link aria-label={`View ${product.name}`} className={`cart-line-visual product-visual--${product.tone}`} href={`/products/${product.slug}`}><span aria-hidden="true">{product.symbol}</span></Link>
              <div className="cart-line-info">
                <p className="product-category">{product.categoryName}</p>
                <Link className="cart-line-name" href={`/products/${product.slug}`}>{product.name}</Link>
                <span className="cart-line-brand">{product.brand}</span>
                <div className="cart-line-mobile-price">{formatPrice(product.price)}</div>
                <div className="cart-quantity-control">
                  <label htmlFor={`quantity-${product.slug}`}>Qty</label>
                  <select aria-label={`Quantity for ${product.name}`} id={`quantity-${product.slug}`} onChange={(event) => updateQuantity(product.slug, Number(event.target.value))} value={line.quantity}>
                    {Array.from({ length: Math.max(1, Math.min(product.stock, 20)) }, (_, index) => index + 1).map((quantity) => <option key={quantity} value={quantity}>{quantity}</option>)}
                  </select>
                  <button onClick={() => removeItem(product.slug)} type="button">Remove</button>
                </div>
              </div>
              <strong className="cart-line-total">{formatPrice(product.price * line.quantity)}</strong>
            </article>
          );
        })}
        <Link className="cart-continue-link" href="/products">← Continue shopping</Link>
      </section>
      <aside className="cart-summary">
        <p className="eyebrow">THE TOTAL</p>
        <h2>Order summary</h2>
        <div className="cart-summary-row"><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
        <div className="cart-summary-row"><span>Delivery</span><span>Calculated by store</span></div>
        <div className="cart-summary-total"><span>Estimated total</span><strong>{formatPrice(subtotal)}</strong></div>
        <p className="cart-summary-note">Final stock and order totals are confirmed by the store when checkout is connected.</p>
        <Button className="cart-checkout-button" href="/checkout" size="lg">Continue to checkout →</Button>
        <p className="cart-secure-note">Secure checkout · COD / Manual payment</p>
      </aside>
    </div>
  );
}
