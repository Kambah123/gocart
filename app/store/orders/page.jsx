'use client'
import { useEffect, useState } from "react"
import Loading from "@/components/Loading"
import { toast } from "react-hot-toast"
import { awaitingPayment, nextStatus, statusLabel, ORDER_STATUSES, statusProgress } from "@/lib/orders/status"

const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₦"

const ACTION_LABELS = {
    PROCESSING: "Start processing",
    SHIPPED: "Mark as shipped",
    DELIVERED: "Mark as delivered",
}

export default function StoreOrders() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [notes,setNotes]=useState({})
    const [busy, setBusy] = useState("")

    useEffect(() => {
        fetch("/api/me/store-orders", { cache: "no-store" })
            .then(async response => {
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || "Unable to load orders.")
                setOrders(data.orders || [])
            })
            .catch(e => toast.error(e.message))
            .finally(() => setLoading(false))
    }, [])

    const advance = async (order) => {
        const target = nextStatus(order.status)
        if (!target) return
        setBusy(order.id)
        try {
            const response = await fetch("/api/me/store-orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: order.id, status: target,deliveryNote:notes[order.id] }),
            })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to update this order.")
            setOrders(items => items.map(item => (item.id === order.id ? { ...item, ...data.order } : item)))
            toast.success(`Order marked ${statusLabel(target).toLowerCase()}.`)
        } catch (error) {
            toast.error(error.message)
        } finally {
            setBusy("")
        }
    }

    if (loading) return <Loading />
    return <>
        <h1 className="text-2xl text-slate-800 font-semibold mb-1">Store orders</h1>
        <p className="mb-5 text-sm text-slate-500">Move each order through processing, shipping and delivery. Cash-on-delivery orders are marked paid when you mark them delivered.</p>
        {orders.length ? <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600"><tr>{["Order", "Customer", "Items", "Total", "Delivery fee", "Payment", "Status", "Action"].map(x => <th key={x} className="p-3 whitespace-nowrap">{x}</th>)}</tr></thead>
            <tbody>{orders.map(order => {
                const target = nextStatus(order.status)
                const progress = statusProgress(order.status)
                return <tr key={order.id} className="border-t align-top">
                    <td className="p-3 font-mono text-xs">{order.id.slice(0, 8)}<p className="mt-1 font-sans text-[11px] text-slate-400">{new Date(order.createdAt).toLocaleDateString("en-NG")}</p></td>
                    <td className="p-3">{order.address?.name || order.user?.name}<p>{order.address?.city}, {order.address?.state}</p>
                    {!order.releasedAt && !order.reviewTransaction && (order.paymentMethod==="COD" || order.isPaid) && <details className="mt-2 min-w-44"><summary className="text-emerald-800 cursor-pointer font-medium">Delivery details</summary>
                    <address className="not-italic whitespace-normal max-w-64 my-2">{[order.address?.street,order.address?.city,order.address?.state,order.address?.zip,order.address?.country].filter(Boolean).join(", ")}</address>
                    <a className="underline" href={"tel:"+order.address?.phone?.replace(/[^+0-9]/g,"")}>{order.address?.phone}</a></details>}</td>
                    <td className="p-3">{order.orderItems.map(item=><p className="min-w-36 whitespace-normal" key={item.productId}>{item.quantity} × {item.productName || item.product.name}</p>)}</td>
                    <td className="p-3 whitespace-nowrap">{currency}{Number(order.total).toLocaleString("en-NG")}</td>
                    <td className="p-3 whitespace-nowrap text-slate-500">{currency}{Number(order.deliveryFee || 0).toLocaleString("en-NG")}</td>
                    <td className="p-3 whitespace-nowrap">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${order.isPaid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{order.reviewTransaction ? "Payment review" : order.releasedAt ? "Expired" : order.isPaid ? "Paid" : "Unpaid"}</span>
                        <p className="mt-1 text-[11px] text-slate-500">{order.paymentMethod === "COD" ? "Cash on delivery" : order.paymentMethod}</p>
                    </td>
                    <td className="p-3">
                        <p className="font-medium text-slate-700">{order.releasedAt ? "Hold released" : statusLabel(order.status)}</p>
                        <div className="mt-2 flex gap-1" aria-label={`Fulfilment step ${progress + 1} of ${ORDER_STATUSES.length}`}>
                            {ORDER_STATUSES.map((step, index) => <span key={step} className={`h-1.5 w-6 rounded-full ${index <= progress ? "bg-[#00502E]" : "bg-slate-200"}`} />)}
                        </div>
                    </td>
                    <td className="p-3">
                        {target==="SHIPPED" && <label className="block text-xs mb-2">Courier or tracking reference<input className="block border rounded p-2 mt-1" maxLength={160} placeholder="Optional · visible to buyer" value={notes[order.id]||""} onChange={e=>setNotes({...notes,[order.id]:e.target.value})}/></label>}
                        {order.deliveryNote && <p className="max-w-52 break-words whitespace-normal">{order.deliveryNote}</p>}
                        {awaitingPayment(order) ? <span className="text-sm text-amber-800">Awaiting payment</span> : target
                            ? <button disabled={busy === order.id} onClick={() => advance(order)} className="rounded-lg bg-[#00502E] px-3 py-2 text-xs font-medium text-white disabled:opacity-50">{busy === order.id ? "Saving..." : ACTION_LABELS[target]}</button>
                            : <span className="text-xs text-slate-400">Fulfilled</span>}
                    </td>
                </tr>
            })}</tbody>
        </table></div> : <p className="text-slate-500 border rounded-lg p-6">No orders have been placed with your store yet.</p>}
    </>
}
