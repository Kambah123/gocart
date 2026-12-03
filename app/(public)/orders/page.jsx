"use client"
import PageTitle from "@/components/PageTitle"
import { useEffect, useState } from "react"
import { useDispatch } from "react-redux"
import { clearCart } from "@/lib/features/cart/cartSlice"
import OrderItem from "@/components/OrderItem"
import Loading from "@/components/Loading"

export default function Orders() {
    const dispatch = useDispatch()
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const [paymentNotice, setPaymentNotice] = useState("")

    useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        if (params.get("payment") === "success" || params.get("checkout") === "created") {
            dispatch(clearCart())
            if (params.get("payment") === "success") setPaymentNotice("Payment confirmed. Your order is now being processed.")
            else setPaymentNotice("Your cash-on-delivery order has been placed.")
        } else if (params.get("payment") === "pending") {
            setPaymentNotice("We are confirming your payment. Refresh this page shortly.")
        } else if (params.get("payment") === "failed") {
            setPaymentNotice("Payment was not completed. Your unpaid order is still available.")
        }
        fetch("/api/me/orders", { cache: "no-store" })
            .then(async response => {
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || "Unable to load orders.")
                setOrders(data.orders || [])
            })
            .catch(e => setError(e.message))
            .finally(() => setLoading(false))
    }, [dispatch])

    if (loading) return <Loading />
    if (error) return <div className="min-h-[60vh] flex items-center justify-center text-slate-500">{error}</div>
    return <div className="min-h-[70vh] mx-6">
        {paymentNotice && <p role="status" className="mx-auto mt-8 max-w-5xl rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">{paymentNotice}</p>}
        {orders.length ? <div className="my-20 max-w-7xl mx-auto">
            <PageTitle heading="My Orders" text={`Showing total ${orders.length} orders`} linkText="Go to home"/>
            <table className="w-full max-w-5xl text-slate-500 table-auto border-separate border-spacing-y-8 border-spacing-x-4">
                <thead><tr className="max-sm:text-sm text-slate-600 max-md:hidden"><th className="text-left">Product</th><th className="text-center">Total Price</th><th className="text-left">Address</th><th className="text-left">Status</th></tr></thead>
                <tbody>{orders.map(order=><OrderItem order={order} key={order.id}/>)}</tbody>
            </table>
        </div> : <div className="min-h-[70vh] flex items-center justify-center text-slate-500"><h1 className="text-2xl sm:text-3xl font-semibold">You have no orders yet</h1></div>}
    </div>
}
