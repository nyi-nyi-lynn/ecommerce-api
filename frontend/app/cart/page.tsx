import Link from "next/link";
import { StorefrontHeader } from "@/components/storefront-header";
import { CartPageContent } from "@/components/cart/cart-page";

export default function CartPage() {
  return <main className="catalog-page"><StorefrontHeader /><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><span>Your bag</span></div><CartPageContent /></main>;
}
