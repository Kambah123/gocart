'use client'
import { useCallback, useEffect, useState } from "react"
import Loading from "@/components/Loading"
import { toast } from "react-hot-toast"
import { awaitingPayment, nextStatus, statusLabel, ORDER_STATUSES } from "@/lib/orders/status"

const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₦"
const ACTION_LABELS = { PROCESSING: "Start processing", SHIPPED: "Mark shipped", DELIVERED: "Mark delivered" }

export default function AdminOrders() {
    const [orders, setOrders] = useState([])
    const [summary, setSummary] = useState(null)
    const [loading, setLoading] = useState(true)
    const [busy, setBusy] = useState("")
    const [statusFilter, setStatusFilter] = useState("")
    const [paidFilter, setPaidFilter] = useState("")

    const load = useCallback(async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (statusFilter) params.set("status", statusFilter)
            if (paidFilter) params.set("paid", paidFilter)
            const response = await fetch(`/api/admin/orders?${params}`, { cache: "no-store" })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to load orders.")
            setOrders(data.orders || [])
            setSummary(data.summary)
        } catch (error) {
            toast.error(error.message)
        } finally {
            setLoading(false)
        }
    }, [statusFilter, paidFilter])

    useEffect(() => { load() }, [load])

    const advance = async (order) => {
        const target = nextStatus(order.status)
        if (!target) return
        setBusy(order.id)
        try {
            const response = await fetch("/api/admin/orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: order.id, status: target }),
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

    if (loading && !summary) return <Loading />

    const cards = summary ? [
        { label: "Orders", value: summary.orders },
        { label: "Paid", value: summary.paidOrders },
        { label: "Unpaid", value: summary.unpaidOrders },
        { label: "Product revenue (paid)", value: `${currency}${Number(summary.paidProductRevenue).toLocaleString("en-NG")}` },
        { label: "Delivery fees (paid)", value: `${currency}${Number(summary.paidDeliveryFees).toLocaleString("en-NG")}` },
        { label: "Unpaid value", value: `${currency}${Number(summary.unpaidValue).toLocaleString("en-NG")}` },
    ] : []

    return <div className="text-slate-600 mb-28">
        <h1 className="text-2xl text-slate-800 font-semibold">Orders</h1>
        <p className="mt-1 text-sm text-slate-500">Product revenue excludes delivery fees, which belong to KebbiMart.</p>

        <div className="my-6 flex flex-wrap gap-3">{cards.map(card => <div key={card.label} className="rounded-lg border border-slate-200 px-4 py-3"><p className="text-xs">{card.label}</p><b className="text-lg text-slate-800">{card.value}</b></div>)}</div>

        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-500">Status</span>
            {[{ key: "", label: "All" }, ...ORDER_STATUSES.map(s => ({ key: s, label: statusLabel(s) }))].map(option => (
                <button key={option.key || "all"} onClick={() => setStatusFilter(option.key)} className={`rounded-full border px-3 py-1 ${statusFilter === option.key ? "border-[#00502E] bg-emerald-50 text-[#00502E]" : "border-slate-200 text-slate-600"}`}>{option.label}</button>
            ))}
            <span className="ml-4 text-slate-500">Payment</span>
            {[{ key: "", label: "All" }, { key: "true", label: "Paid" }, { key: "false", label: "Unpaid" }].map(option => (
                <button key={option.key || "any"} onClick={() => setPaidFilter(option.key)} className={`rounded-full border px-3 py-1 ${paidFilter === option.key ? "border-[#00502E] bg-emerald-50 text-[#00502E]" : "border-slate-200 text-slate-600"}`}>{option.label}</button>
            ))}
        </div>

        {orders.length ? <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50"><tr>{["Order", "Store", "Customer", "Items", "Total", "Delivery", "Payment", "Status", "Action"].map(x => <th key={x} className="whitespace-nowrap p-3">{x}</th>)}</tr></thead>
            <tbody>{orders.map(order => {
                const target = nextStatus(order.status)
                return <tr key={order.id} className="border-t align-top">
                    <td className="p-3 font-mono text-xs">{order.id.slice(0, 8)}<p className="mt-1 font-sans text-[11px] text-slate-400">{new Date(order.createdAt).toLocaleDateString("en-NG")}</p></td>
                    <td className="p-3">{order.store?.name}<p className="text-xs text-slate-500">@{order.store?.username}</p></td>
                    <td className="p-3">{order.user?.name}<p className="text-xs text-slate-500">{order.address?.city}, {order.address?.state}</p></td>
                    <td className="p-3">{order.orderItems.reduce((n, item) => n + item.quantity, 0)}</td>
                    <td className="whitespace-nowrap p-3">{currency}{Number(order.total).toLocaleString("en-NG")}</td>
                    <td className="whitespace-nowrap p-3 text-slate-500">{currency}{Number(order.deliveryFee || 0).toLocaleString("en-NG")}</td>
                    <td className="whitespace-nowrap p-3"><span className={`rounded-full px-2 py-0.5 text-xs ${order.isPaid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{order.reviewTransaction ? "Payment review" : order.releasedAt ? "Expired" : order.isPaid ? "Paid" : "Unpaid"}</span><p className="mt-1 text-[11px] text-slate-500">{order.paymentMethod}</p>{order.reviewTransaction && <p className="text-amber-800">Review transaction #{order.reviewTransaction}</p>}</td>
                    <td className="p-3">{order.releasedAt ? "Hold released" : statusLabel(order.status)}</td>
                    <td className="p-3">{awaitingPayment(order) ? <span className="text-xs text-amber-800">{order.releasedAt ? "Closed" : "Awaiting payment"}</span> : target
                        ? <button disabled={busy === order.id} onClick={() => advance(order)} className="rounded-lg bg-slate-700 px-3 py-2 text-xs font-medium text-white disabled:opacity-50">{busy === order.id ? "Saving..." : ACTION_LABELS[target]}</button>
                        : <span className="text-xs text-slate-400">Complete</span>}</td>
                </tr>
            })}</tbody>
        </table></div> : <p className="rounded-lg border p-6 text-slate-500">No orders match this filter.</p>}
    </div>
}
