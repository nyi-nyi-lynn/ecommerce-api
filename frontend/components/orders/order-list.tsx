"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { formatOrderDate, formatOrderPrice, mapApiOrder, orderStatusLabels, paymentStatusLabels, type ApiOrder, type Order, type OrderStatus } from "@/lib/order-data";

const filters: Array<{ value: "ALL" | OrderStatus; label: string }> = [
  { value: "ALL", label: "All orders" }, { value: "PENDING", label: "Pending" },
  { value: "PROCESSING", label: "Processing" }, { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" }, { value: "CANCELLED", label: "Cancelled" },
];
export function OrderList() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("ALL");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!user) { setLoading(false); return; }
    let active = true;
    api.get<{ items: ApiOrder[] }>(`/orders?page=1&limit=50`, true)
      .then((data) => { if (active) setOrders((data.items ?? []).map(mapApiOrder)); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load orders."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);
  const visible = filter === "ALL" ? orders : orders.filter((order) => order.status === filter);
  return <section className="orders-section">
    <div className="orders-heading"><div><p className="eyebrow">YOUR NORTHSTAR ACCOUNT</p><h1>Your orders.</h1><p>Keep track of your purchases, from checkout to delivery.</p></div><span className="orders-total">{orders.length} orders</span></div>
    {!user && <div className="catalog-empty"><h2>Sign in to view your orders.</h2><p>Your order history is linked to your customer account.</p><Link href="/login?next=%2Forders">Sign in</Link></div>}
    {user && <><div className="order-filters" aria-label="Filter orders">{filters.map((item) => <button aria-pressed={filter === item.value} className={filter === item.value ? "order-filter order-filter--active" : "order-filter"} key={item.value} onClick={() => setFilter(item.value)} type="button">{item.label}</button>)}</div>
      {loading ? <p className="orders-demo-note">Loading your orders…</p> : error ? <p className="form-notice form-notice--error">{error}</p> : visible.length ? <div className="order-list">{visible.map((order) => <article className="order-card" key={order.id}>
        <div className="order-card-top"><div><span className="order-card-label">ORDER NUMBER</span><strong>{order.orderNumber}</strong></div><span className={`order-status order-status--${order.status.toLowerCase()}`}>{orderStatusLabels[order.status]}</span></div>
        <div className="order-card-meta"><span>Placed {formatOrderDate(order.createdAt)}</span><span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</span><span>{paymentStatusLabels[order.paymentStatus]} · {order.paymentMethod}</span></div>
        <div className="order-card-bottom"><div><span className="order-card-label">ORDER TOTAL</span><strong>{formatOrderPrice(order.totalAmount)}</strong></div><Link href={`/orders/${order.id}`}>View details ↗</Link></div>
      </article>)}</div> : <div className="catalog-empty"><h2>{orders.length ? "No matching orders." : "No orders yet."}</h2><p>Your purchases will appear here after checkout.</p><Link href="/products">Explore products</Link></div>}
    </>}
  </section>;
}
