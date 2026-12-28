import Link from "next/link";
import { StorefrontHeader } from "@/components/storefront-header";
import { OrderDetail } from "@/components/orders/order-detail";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <main className="catalog-page"><StorefrontHeader /><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/orders">My orders</Link><span>/</span><span>Order details</span></div><OrderDetail orderId={id} /></main>;
}
