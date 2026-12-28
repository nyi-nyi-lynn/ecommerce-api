import Link from "next/link";
import { StorefrontHeader } from "@/components/storefront-header";
import { OrderList } from "@/components/orders/order-list";

export default function OrdersPage() {
  return <main className="catalog-page"><StorefrontHeader /><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><span>My orders</span></div><OrderList /></main>;
}
