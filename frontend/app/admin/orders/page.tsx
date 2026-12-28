"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { formatOrderDate, formatOrderPrice, orderStatusLabels, paymentStatusLabels, sampleOrders, type OrderStatus } from "@/lib/order-data";

const statuses: Array<"ALL" | OrderStatus> = ["ALL", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

export default function AdminOrdersPage() {
  const [status, setStatus] = useState<(typeof statuses)[number]>("ALL");
  const orders = useMemo(() => status === "ALL" ? sampleOrders : sampleOrders.filter((order) => order.status === status), [status]);
  return <main className="admin-shell"><AdminSidebar /><section className="admin-content">
    <header className="admin-topbar"><span>Management / Orders</span><Link href="/">View storefront ↗</Link></header>
    <div className="admin-heading"><p className="eyebrow">ORDER MANAGEMENT</p><h1>Orders.</h1><p>Review customer purchases, payment states and fulfillment progress.</p></div>
    <div className="admin-toolbar"><div className="admin-filter-row">{statuses.map((item) => <button aria-pressed={status === item} className={status === item ? "admin-filter admin-filter-active" : "admin-filter"} key={item} onClick={() => setStatus(item)} type="button">{item === "ALL" ? "All orders" : orderStatusLabels[item]}</button>)}</div><span className="admin-record-count">{orders.length} preview records</span></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>DATE</th><th>PAYMENT</th><th>STATUS</th><th>TOTAL</th><th /></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><strong>{order.orderNumber}</strong></td><td><span>Customer preview</span></td><td>{formatOrderDate(order.createdAt)}</td><td><span>{paymentStatusLabels[order.paymentStatus]}</span><small>{order.paymentMethod}</small></td><td><span className={`order-status order-status--${order.status.toLowerCase()}`}>{orderStatusLabels[order.status]}</span></td><td><strong>{formatOrderPrice(order.totalAmount)}</strong></td><td><Link className="admin-table-link" href={`/orders/${order.id}`}>Details ↗</Link></td></tr>)}</tbody></table></div>
    <p className="admin-data-note">Sample data only. The admin Orders API supports GET /api/admin/orders and PATCH /api/admin/orders/:id/status. Live order updates are not enabled in this UI phase.</p>
  </section></main>;
}
