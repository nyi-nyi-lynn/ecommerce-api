export type OrderStatus = "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED" | "UNDER_REVIEW" | "REJECTED";
export type OrderItem = { id: string; productName: string; quantity: number; unitPrice: number; subtotal: number };
export type OrderEvent = { id: string; status: OrderStatus; label: string; description: string; createdAt: string };
export type Order = {
  id: string; orderNumber: string; status: OrderStatus; paymentMethod: "COD" | "MANUAL";
  paymentStatus: PaymentStatus; totalAmount: number; createdAt: string;
  shipping: { name: string; phone: string; address: string };
  items: OrderItem[]; history: OrderEvent[]; note: string | null;
};
export type ApiOrder = {
  id: string; orderNumber: string; status: OrderStatus; paymentMethod: "COD" | "MANUAL"; paymentStatus?: PaymentStatus;
  total?: string | number; totalAmount?: string | number; createdAt: string;
  shipping?: { name: string; phone: string; address: string };
  shippingName?: string; shippingPhone?: string; shippingAddress?: string; note?: string | null; notes?: string | null;
  items?: Array<{ id: string; productName?: string; productNameSnapshot?: string; quantity: number; unitPrice?: string | number; unitPriceSnapshot?: string | number; subtotal?: string | number; lineTotal?: string | number }>;
  payment?: { status?: PaymentStatus; method?: "COD" | "MANUAL" };
  history?: Array<{ id: string; status: OrderStatus; createdAt: string; description?: string; note?: string }>;
};
const amount = (value: string | number | undefined) => Number(value ?? 0);
export function mapApiOrder(order: ApiOrder): Order {
  return {
    id: order.id, orderNumber: order.orderNumber, status: order.status, paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus ?? order.payment?.status ?? "PENDING",
    totalAmount: amount(order.totalAmount ?? order.total), createdAt: order.createdAt,
    shipping: order.shipping ?? { name: order.shippingName ?? "", phone: order.shippingPhone ?? "", address: order.shippingAddress ?? "" },
    items: (order.items ?? []).map((item) => ({ id: item.id, productName: item.productName ?? item.productNameSnapshot ?? "Product", quantity: item.quantity, unitPrice: amount(item.unitPrice ?? item.unitPriceSnapshot), subtotal: amount(item.subtotal ?? item.lineTotal) })),
    history: (order.history ?? []).map((event) => ({ id: event.id, status: event.status, label: event.status.replaceAll("_", " "), description: event.description ?? event.note ?? "", createdAt: event.createdAt })),
    note: order.note ?? order.notes ?? null,
  };
}
export const sampleOrders: Order[] = [];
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
  UNPAID: "Unpaid", PENDING: "Pending", PAID: "Paid", FAILED: "Failed", CANCELLED: "Cancelled", REFUNDED: "Refunded", UNDER_REVIEW: "Under review", REJECTED: "Rejected",
};
