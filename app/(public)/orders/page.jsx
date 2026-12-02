'use client'
import PageTitle from "@/components/PageTitle"
import { useEffect, useState } from "react"
import OrderItem from "@/components/OrderItem"
import Loading from "@/components/Loading"

export default function Orders() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    useEffect(() => {
        fetch("/api/me/orders", { cache: "no-store" })
            .then(async response => {
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || "Unable to load orders.")
                setOrders(data.orders || [])
            })
            .catch(e => setError(e.message))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <Loading />
    if (error) return <div className="min-h-[60vh] flex items-center justify-center text-slate-500">{error}</div>
    return <div className="min-h-[70vh] mx-6">
        {orders.length ? <div className="my-20 max-w-7xl mx-auto">
            <PageTitle heading="My Orders" text={`Showing total ${orders.length} orders`} linkText="Go to home"/>
            <table className="w-full max-w-5xl text-slate-500 table-auto border-separate border-spacing-y-8 border-spacing-x-4">
                <thead><tr className="max-sm:text-sm text-slate-600 max-md:hidden"><th className="text-left">Product</th><th className="text-center">Total Price</th><th className="text-left">Address</th><th className="text-left">Status</th></tr></thead>
                <tbody>{orders.map(order=><OrderItem order={order} key={order.id}/>)}</tbody>
            </table>
        </div> : <div className="min-h-[70vh] flex items-center justify-center text-slate-500"><h1 className="text-2xl sm:text-3xl font-semibold">You have no orders yet</h1></div>}
    </div>
}
