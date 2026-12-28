"use client";
import Link from "next/link";
import { StorefrontHeader } from "@/components/storefront-header";
import { OrderList } from "@/components/orders/order-list";
import { AuthGuard } from "@/components/auth/auth-guard";
export default function OrdersPage(){return <AuthGuard><main className="catalog-page"><StorefrontHeader/><div className="catalog-breadcrumb"><Link href="/">Home</Link><span>/</span><span>My orders</span></div><OrderList/></main></AuthGuard>}
