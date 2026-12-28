import Link from "next/link";
import { StorefrontHeader } from "@/components/storefront-header";
import { CheckoutForm } from "@/components/cart/checkout-form";

export default function CheckoutPage() {
  return <main className="catalog-page"><StorefrontHeader /><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/cart">Your bag</Link><span>/</span><span>Checkout</span></div><CheckoutForm /></main>;
}
