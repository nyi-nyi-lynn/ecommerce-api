"use client";

import Link from "next/link";
import { useState } from "react";
import { formatOrderDate, formatOrderPrice, getSampleOrder, orderStatusLabels, paymentStatusLabels, type OrderStatus } from "@/lib/order-data";

const progress: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

export function OrderDetail({ orderId }: { orderId: string }) {
  const order = getSampleOrder(orderId);
  const [cancelMessage, setCancelMessage] = useState("");

  if (!order) return <section className="order-not-found"><p className="eyebrow">ORDER NOT FOUND</p><h1>We couldn't find that order.</h1><p>Check the order number or return to your order history.</p><Link href="/orders">Back to my orders</Link></section>;

  const currentStep = progress.indexOf(order.status);
  const canCancel = order.status === "PENDING" && order.paymentStatus !== "PAID";

  function requestCancel() {
    setCancelMessage("Order cancellation requires the authenticated Orders API. No cancellation has been submitted.");
  }

  return (
    <section className="order-detail-page">
      <div className="order-detail-back"><Link href="/orders">← Back to my orders</Link><span>ORDER DETAILS</span></div>
      <div className="order-detail-heading"><div><p className="eyebrow">THANK YOU FOR SHOPPING WITH US</p><h1>Order details.</h1><p>{order.orderNumber} · Placed {formatOrderDate(order.createdAt)}</p></div><span className={`order-status order-status--${order.status.toLowerCase()}`}>{orderStatusLabels[order.status]}</span></div>
      {order.status !== "CANCELLED" ? <div className="order-progress" aria-label="Order progress">
        {progress.map((step, index) => <div className={index <= currentStep ? "order-progress-step order-progress-step--done" : "order-progress-step"} key={step}><span className="order-progress-dot">{index < currentStep ? "✓" : index + 1}</span><span>{orderStatusLabels[step]}</span></div>)}
      </div> : <div className="order-cancelled-banner">This order has been cancelled.</div>}
      <div className="order-detail-grid">
        <div className="order-detail-main">
          <section className="order-panel"><p className="eyebrow">ITEMS IN THIS ORDER</p><h2>Order items</h2>{order.items.map((item) => <div className="order-detail-item" key={item.id}><div><strong>{item.productName}</strong><span>Quantity: {item.quantity} × {formatOrderPrice(item.unitPrice)}</span></div><strong>{formatOrderPrice(item.subtotal)}</strong></div>)}<div className="order-detail-total"><span>Total amount</span><strong>{formatOrderPrice(order.totalAmount)}</strong></div></section>
          <section className="order-panel"><p className="eyebrow">ORDER ACTIVITY</p><h2>Order timeline</h2><ol className="order-timeline">{order.history.map((event) => <li key={event.id}><span className="order-timeline-dot" /><div><strong>{event.label}</strong><p>{event.description}</p><time dateTime={event.createdAt}>{formatOrderDate(event.createdAt)}</time></div></li>)}</ol></section>
        </div>
        <aside className="order-detail-aside">
          <section className="order-panel"><p className="eyebrow">DELIVERY</p><h2>Shipping details</h2><strong>{order.shipping.name}</strong><p>{order.shipping.phone}</p><p>{order.shipping.address}</p>{order.note && <div className="order-customer-note"><span>Order note</span>{order.note}</div>}</section>
          <section className="order-panel"><p className="eyebrow">PAYMENT</p><h2>Payment details</h2><div className="order-info-row"><span>Method</span><strong>{order.paymentMethod}</strong></div><div className="order-info-row"><span>Status</span><strong>{paymentStatusLabels[order.paymentStatus]}</strong></div><div className="order-info-row"><span>Amount</span><strong>{formatOrderPrice(order.totalAmount)}</strong></div></section>
          {canCancel && <section className="order-panel order-cancel-panel"><h2>Need to cancel?</h2><p>Only pending and unpaid orders can be cancelled.</p><button onClick={requestCancel} type="button">Request cancellation</button>{cancelMessage && <p aria-live="polite">{cancelMessage}</p>}</section>}
        </aside>
      </div>
      <p className="orders-demo-note">This is sample order information for UI preview. Live order status and cancellation are not connected yet.</p>
    </section>
  );
}
