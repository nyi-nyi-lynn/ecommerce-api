"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { AdminSidebar } from "@/components/admin-sidebar";
import { PermissionGate } from "@/components/auth/permission-gate";
import { api } from "@/lib/api-client";
import { formatOrderDate,formatOrderPrice,orderStatusLabels,paymentStatusLabels,type ApiOrder,type Order,type OrderStatus,mapApiOrder } from "@/lib/order-data";
const statuses:Array<"ALL"|OrderStatus>=["ALL","PENDING","CONFIRMED","PROCESSING","SHIPPED","DELIVERED","CANCELLED"];
export default function AdminOrdersPage(){
 const [status,setStatus]=useState<(typeof statuses)[number]>("ALL");const [orders,setOrders]=useState<Order[]>([]);const [error,setError]=useState("");const [loading,setLoading]=useState(true);
 async function load(){setLoading(true);setError("");try{const q=status==="ALL"?"":`?status=${status}`;const result=await api.get<{items:ApiOrder[]}>(`/admin/orders?page=1&limit=50${q}`,true);setOrders((result.items??[]).map(mapApiOrder))}catch(e){setError(e instanceof Error?e.message:"Unable to load orders")}finally{setLoading(false)}}
 useEffect(()=>{void load()},[status]);
 async function update(order:Order,next:OrderStatus){try{await api.patch(`/admin/orders/${order.id}/status`,{status:next},true);await load()}catch(e){setError(e instanceof Error?e.message:"Unable to update order")}}
 return <PermissionGate permissions={["order:read"]}><main className="admin-shell"><AdminSidebar/><section className="admin-content"><header className="admin-topbar"><span>Management / Orders</span><Link href="/">View storefront ↗</Link></header><div className="admin-heading"><p className="eyebrow">ORDER MANAGEMENT</p><h1>Orders.</h1><p>Review customer purchases, payment states and fulfillment progress.</p></div>
 <div className="admin-toolbar"><div className="admin-filter-row">{statuses.map(s=><button aria-pressed={status===s} className={status===s?"admin-filter admin-filter-active":"admin-filter"} key={s} onClick={()=>setStatus(s)} type="button">{s==="ALL"?"All orders":orderStatusLabels[s]}</button>)}</div><span className="admin-record-count">{orders.length} orders</span></div>
 {loading?<p>Loading orders…</p>:error?<p className="form-notice form-notice--error">{error}</p>:null}
 <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ORDER</th><th>DATE</th><th>PAYMENT</th><th>STATUS</th><th>TOTAL</th><th>UPDATE STATUS</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td><strong>{o.orderNumber}</strong></td><td>{formatOrderDate(o.createdAt)}</td><td>{paymentStatusLabels[o.paymentStatus]}<small>{o.paymentMethod}</small></td><td><span className={`order-status order-status--${o.status.toLowerCase()}`}>{orderStatusLabels[o.status]}</span></td><td><strong>{formatOrderPrice(o.totalAmount)}</strong></td><td>{o.status==="CANCELLED"||o.status==="DELIVERED"? "—":<select aria-label={`Update status for ${o.orderNumber}`} defaultValue="" onChange={e=>{if(e.target.value)void update(o,e.target.value as OrderStatus)}}><option value="" disabled>Change…</option>{(["CONFIRMED","PROCESSING","SHIPPED","DELIVERED","CANCELLED"] as OrderStatus[]).map(s=><option key={s} value={s}>{orderStatusLabels[s]}</option>)}</select>}</td></tr>)}</tbody></table></div>
 <p className="admin-data-note">Status transitions are validated by the backend. Invalid transitions and missing permissions are returned as API errors.</p>
 </section></main></PermissionGate>;
}
