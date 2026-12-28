"use client";
import Link from "next/link";
import {useParams} from "next/navigation";
import {StorefrontHeader} from "@/components/storefront-header";
import {OrderDetail} from "@/components/orders/order-detail";
import {AuthGuard} from "@/components/auth/auth-guard";
export default function OrderDetailPage(){const params=useParams<{id:string}>();return <AuthGuard><main className="catalog-page"><StorefrontHeader/><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/orders">My orders</Link><span>/</span><span>Order details</span></div><OrderDetail orderId={params.id}/></main></AuthGuard>}
