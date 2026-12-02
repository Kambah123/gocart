'use client'
import { useEffect, useState } from "react"
import Loading from "@/components/Loading"
import { toast } from "react-hot-toast"

const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₦"

export default function StoreOrders() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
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
    if (loading) return <Loading />
    return <>
        <h1 className="text-2xl text-slate-800 font-semibold mb-5">Store orders</h1>
        {orders.length ? <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50"><tr>{["Order","Customer","Items","Total","Payment","Status","Date"].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead>
            <tbody>{orders.map(order=><tr key={order.id} className="border-t">
                <td className="p-3 font-mono text-xs">{order.id.slice(0,8)}</td><td className="p-3">{order.user?.name}</td>
                <td className="p-3">{order.orderItems.reduce((n,item)=>n+item.quantity,0)}</td><td className="p-3">{currency}{Number(order.total).toLocaleString("en-NG")}</td>
                <td className="p-3">{order.paymentMethod}</td><td className="p-3">{order.status}</td><td className="p-3">{new Date(order.createdAt).toLocaleDateString("en-NG")}</td>
            </tr>)}</tbody>
        </table></div> : <p className="text-slate-500 border rounded-lg p-6">No orders have been placed with your store yet.</p>}
    </>
}
