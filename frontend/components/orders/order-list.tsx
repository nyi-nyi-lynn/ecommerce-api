"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatOrderDate, formatOrderPrice, orderStatusLabels, paymentStatusLabels, sampleOrders, type OrderStatus } from "@/lib/order-data";

const filters: Array<{ value: "ALL" | OrderStatus; label: string }> = [
  { value: "ALL", label: "All orders" }, { value: "PENDING", label: "Pending" },
  { value: "PROCESSING", label: "Processing" }, { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" }, { value: "CANCELLED", label: "Cancelled" },
];

export function OrderList() {
  const [filter, setFilter] = useState<(typeof filters)[number]["value"]>("ALL");
  const orders = useMemo(() => filter === "ALL" ? sampleOrders : sampleOrders.filter((order) => order.status === filter), [filter]);

  return (
    <section className="orders-section">
      <div className="orders-heading"><div><p className="eyebrow">YOUR NORTHSTAR ACCOUNT</p><h1>Your orders.</h1><p>Keep track of your purchases, from checkout to delivery.</p></div><span className="orders-total">{sampleOrders.length} sample orders</span></div>
      <div className="order-filters" aria-label="Filter orders">
        {filters.map((item) => <button aria-pressed={filter === item.value} className={filter === item.value ? "order-filter order-filter--active" : "order-filter"} key={item.value} onClick={() => setFilter(item.value)} type="button">{item.label}</button>)}
      </div>
      {orders.length ? <div className="order-list">{orders.map((order) => (
        <article className="order-card" key={order.id}>
          <div className="order-card-top"><div><span className="order-card-label">ORDER NUMBER</span><strong>{order.orderNumber}</strong></div><span className={`order-status order-status--${order.status.toLowerCase()}`}>{orderStatusLabels[order.status]}</span></div>
          <div className="order-card-meta"><span>Placed {formatOrderDate(order.createdAt)}</span><span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</span><span>{paymentStatusLabels[order.paymentStatus]} · {order.paymentMethod}</span></div>
          <div className="order-card-bottom"><div><span className="order-card-label">ORDER TOTAL</span><strong>{formatOrderPrice(order.totalAmount)}</strong></div><Link href={`/orders/${order.id}`}>View details <span aria-hidden="true">↗</span></Link></div>
        </article>
      ))}</div> : <div className="catalog-empty"><span>◌</span><h2>No {filter.toLowerCase()} orders.</h2><p>Orders with this status will appear here.</p><button onClick={() => setFilter("ALL")} type="button">View all orders</button></div>}
      <p className="orders-demo-note">Preview data only — connect your account to the Orders API to view your real purchase history.</p>
    </section>
  );
}
