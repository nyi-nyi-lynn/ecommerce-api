export type OrderStatus = "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED";
export type OrderItem = { id: string; productName: string; quantity: number; unitPrice: number; subtotal: number };
export type OrderEvent = { id: string; status: OrderStatus; label: string; description: string; createdAt: string };
export type Order = {
  id: string; orderNumber: string; status: OrderStatus; paymentMethod: "COD" | "MANUAL";
  paymentStatus: PaymentStatus; totalAmount: number; createdAt: string;
  shipping: { name: string; phone: string; address: string };
  items: OrderItem[]; history: OrderEvent[]; note: string | null;
};

export const sampleOrders: Order[] = [
  {
    id: "sample-order-1001", orderNumber: "ORD-20261218-A1B2C3", status: "SHIPPED",
    paymentMethod: "COD", paymentStatus: "UNPAID", totalAmount: 184500, createdAt: "2026-12-18T09:30:00.000Z",
    shipping: { name: "Alex Morgan", phone: "+95 9 123 456 789", address: "No. 12, Pyay Road, Kamayut Township, Yangon" },
    items: [
      { id: "item-1", productName: "Everyday Ceramic Mug", quantity: 2, unitPrice: 42000, subtotal: 84000 },
      { id: "item-2", productName: "Soft Linen Tote", quantity: 1, unitPrice: 100500, subtotal: 100500 },
    ],
    history: [
      { id: "event-1", status: "PENDING", label: "Order placed", description: "Your order has been received.", createdAt: "2026-12-18T09:30:00.000Z" },
      { id: "event-2", status: "CONFIRMED", label: "Order confirmed", description: "The store confirmed your order.", createdAt: "2026-12-18T11:00:00.000Z" },
      { id: "event-3", status: "PROCESSING", label: "Preparing your order", description: "Your items are being prepared.", createdAt: "2026-12-19T04:00:00.000Z" },
      { id: "event-4", status: "SHIPPED", label: "On the way", description: "Your order has been handed to delivery.", createdAt: "2026-12-20T06:30:00.000Z" },
    ], note: "Please call before delivery.",
  },
  {
    id: "sample-order-1002", orderNumber: "ORD-20261210-D4E5F6", status: "DELIVERED",
    paymentMethod: "MANUAL", paymentStatus: "PAID", totalAmount: 96500, createdAt: "2026-12-10T05:15:00.000Z",
    shipping: { name: "Alex Morgan", phone: "+95 9 123 456 789", address: "No. 12, Pyay Road, Kamayut Township, Yangon" },
    items: [{ id: "item-3", productName: "Minimal Desk Organizer", quantity: 1, unitPrice: 96500, subtotal: 96500 }],
    history: [
      { id: "event-5", status: "PENDING", label: "Order placed", description: "Your order has been received.", createdAt: "2026-12-10T05:15:00.000Z" },
      { id: "event-6", status: "CONFIRMED", label: "Order confirmed", description: "The store confirmed your order.", createdAt: "2026-12-10T06:00:00.000Z" },
      { id: "event-7", status: "PROCESSING", label: "Preparing your order", description: "Your items are being prepared.", createdAt: "2026-12-10T08:00:00.000Z" },
      { id: "event-8", status: "SHIPPED", label: "On the way", description: "Your order is on its way.", createdAt: "2026-12-11T02:00:00.000Z" },
      { id: "event-9", status: "DELIVERED", label: "Delivered", description: "Your order was delivered.", createdAt: "2026-12-12T08:45:00.000Z" },
    ], note: null,
  },
  {
    id: "sample-order-1003", orderNumber: "ORD-20261204-G7H8J9", status: "CANCELLED",
    paymentMethod: "COD", paymentStatus: "CANCELLED", totalAmount: 52000, createdAt: "2026-12-04T13:10:00.000Z",
    shipping: { name: "Alex Morgan", phone: "+95 9 123 456 789", address: "No. 12, Pyay Road, Kamayut Township, Yangon" },
    items: [{ id: "item-4", productName: "Pocket Notebook Set", quantity: 2, unitPrice: 26000, subtotal: 52000 }],
    history: [
      { id: "event-10", status: "PENDING", label: "Order placed", description: "Your order has been received.", createdAt: "2026-12-04T13:10:00.000Z" },
      { id: "event-11", status: "CANCELLED", label: "Order cancelled", description: "This order was cancelled.", createdAt: "2026-12-04T14:05:00.000Z" },
    ], note: null,
  },
];

export function getSampleOrder(id: string) { return sampleOrders.find((order) => order.id === id || order.orderNumber === id); }
export function formatOrderPrice(amount: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "MMK", maximumFractionDigits: 0 }).format(amount);
}
export function formatOrderDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}
export const orderStatusLabels: Record<OrderStatus, string> = {
  PENDING: "Pending", CONFIRMED: "Confirmed", PROCESSING: "Processing",
  SHIPPED: "Shipped", DELIVERED: "Delivered", CANCELLED: "Cancelled",
};
export const paymentStatusLabels: Record<PaymentStatus, string> = {
  UNPAID: "Unpaid", PENDING: "Pending", PAID: "Paid", FAILED: "Failed", CANCELLED: "Cancelled", REFUNDED: "Refunded",
};
