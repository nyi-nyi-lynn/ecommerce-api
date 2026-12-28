"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-store";
import { formatPrice, useCatalog } from "@/lib/catalog-data";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

type PaymentMethod = "COD" | "MANUAL";
export function CheckoutForm() {
  const { lines, subtotal, hydrated, clearCart } = useCart();
  const { products } = useCatalog();
  const { user } = useAuth();
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const shippingName = String(form.get("shippingName") ?? "").trim();
    const shippingPhone = String(form.get("shippingPhone") ?? "").trim();
    const shippingAddress = String(form.get("shippingAddress") ?? "").trim();
    const note = String(form.get("note") ?? "").trim();
    if (!user) { router.push("/login?next=%2Fcheckout"); return; }
    if (!shippingName || shippingName.length > 100) return setNotice("Enter a recipient name (maximum 100 characters).");
    if (!shippingPhone || shippingPhone.length > 30) return setNotice("Enter a valid contact phone number (maximum 30 characters).");
    if (!shippingAddress || shippingAddress.length > 5000) return setNotice("Enter a delivery address (maximum 5,000 characters).");
    if (note.length > 500) return setNotice("Order note must be 500 characters or fewer.");
    setSubmitting(true); setNotice("");
    try {
      const order = await api.post<{ id: string; orderNumber: string }>("/orders/checkout", {
        paymentMethod, shippingName, shippingPhone, shippingAddress, note: note || undefined,
      }, true);
      await clearCart();
      router.push(`/orders/${order.id}?placed=1`);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Unable to place order."); }
    finally { setSubmitting(false); }
  }

  if (!hydrated) return <div className="cart-loading">Loading checkout…</div>;
  if (lines.length === 0) return <section className="cart-empty"><p className="eyebrow">CHECKOUT</p><h1>Your bag is empty.</h1><p>Add a product before continuing to checkout.</p><Button href="/products">Explore products</Button></section>;

  return <div className="checkout-layout">
    <form className="checkout-form" onSubmit={handleSubmit} noValidate>
      <div className="cart-section-heading"><div><p className="eyebrow">ALMOST YOURS</p><h1>Delivery details.</h1></div></div>
      {!user && <p className="checkout-notice">Please <Link href="/login?next=%2Fcheckout">sign in</Link> before placing your order. Your local bag will remain available.</p>}
      <section className="checkout-section"><h2>Where should we send it?</h2>
        <label className="checkout-field"><span>Recipient name *</span><input autoComplete="name" maxLength={100} name="shippingName" placeholder="Full name" required defaultValue={user?.name ?? ""} /></label>
        <label className="checkout-field"><span>Contact phone *</span><input autoComplete="tel" maxLength={30} name="shippingPhone" placeholder="+95 ..." required defaultValue={user?.phone ?? ""} type="tel" /></label>
        <label className="checkout-field"><span>Delivery address *</span><textarea autoComplete="street-address" maxLength={5000} name="shippingAddress" placeholder="House number, street, township, city..." required rows={4} /></label>
        <label className="checkout-field"><span>Order note <small>Optional · 500 characters</small></span><textarea maxLength={500} name="note" placeholder="Delivery instructions..." rows={3} /></label>
      </section>
      <section className="checkout-section"><h2>Payment method</h2>
        <label className={paymentMethod === "COD" ? "payment-choice payment-choice--active" : "payment-choice"}><input checked={paymentMethod === "COD"} name="paymentMethod" onChange={() => setPaymentMethod("COD")} type="radio" /><span><strong>Cash on Delivery</strong><small>Pay when your order arrives.</small></span></label>
        <label className={paymentMethod === "MANUAL" ? "payment-choice payment-choice--active" : "payment-choice"}><input checked={paymentMethod === "MANUAL"} name="paymentMethod" onChange={() => setPaymentMethod("MANUAL")} type="radio" /><span><strong>Manual payment</strong><small>Payment instructions will be provided by the store.</small></span></label>
      </section>
      <p aria-live="polite" className={notice ? "checkout-notice" : "checkout-notice checkout-notice--empty"}>{notice}</p>
      <Button disabled={submitting} size="lg" type="submit">{submitting ? "Placing order…" : "Place order →"}</Button>
      <p className="checkout-integration-note">Prices and stock are validated by the server at checkout.</p>
    </form>
    <aside className="cart-summary checkout-summary"><p className="eyebrow">YOUR SELECTION</p><h2>Order summary</h2>
      {lines.map((line) => { const product = products.find((item) => item.slug === line.productSlug); if (!product) return null; return <div className="checkout-summary-item" key={line.productSlug}><span>{product.name} <small>× {line.quantity}</small></span><strong>{formatPrice(product.price * line.quantity)}</strong></div>; })}
      <div className="cart-summary-total"><span>Estimated total</span><strong>{formatPrice(subtotal)}</strong></div><Link className="cart-continue-link" href="/cart">← Back to bag</Link>
    </aside>
  </div>;
}
