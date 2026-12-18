"use client"
import Requests from "@/components/Requests"
import PageTitle from "@/components/PageTitle"
import { useEffect, useState } from "react"
import { useDispatch, useStore } from "react-redux"
import { clearCart } from "@/lib/features/cart/cartSlice"
import OrderItem from "@/components/OrderItem"
import Loading from "@/components/Loading"

export default function Orders() {
    const dispatch = useDispatch()
    const store = useStore()
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const [paymentNotice, setPaymentNotice] = useState("")

    useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        fetch("/api/me/orders", { cache: "no-store" })
            .then(async response => {
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || "Unable to load orders.")
                const rows = data.orders || []
                setOrders(rows)
                const ref = params.get("ref")
                const matches = rows.filter(o => ref && o.paymentReference === ref)
                if (matches.length && matches.every(o => o.isPaid)) {
                    setPaymentNotice("Payment confirmed. Your order is now being processed.")
                    let attempt
                    try { attempt = JSON.parse(sessionStorage.getItem("km:checkout")) } catch {}
                    if (attempt?.reference === ref) {
                        const cart = store.getState().cart.cartItems
                        if (attempt.items.length === Object.keys(cart).length && attempt.items.every(([id,q]) => cart[id] === q)) dispatch(clearCart())
                        sessionStorage.removeItem("km:checkout")
                    }
                } else if (matches.some(o => o.reviewTransaction)) {
                    setPaymentNotice("Your payment arrived after the hold ended. Contact support before placing another order.")
                } else if (matches.some(o => !o.releasedAt)) {
                    setPaymentNotice("Waiting for payment confirmation. Refresh this page shortly.")
                } else if (params.get("payment") === "failed") {
                    setPaymentNotice("Payment was not completed. Unpaid reservations expire after 30 minutes.")
                } else if (rows.some(o => o.id === params.get("created") && o.paymentMethod === "COD")) {
                    setPaymentNotice("Your cash-on-delivery order has been placed.")
                }
            })
            .catch(e => setError(e.message))
            .finally(() => setLoading(false))
    }, [dispatch,store])

    if (loading) return <Loading />
    if (error) return <div className="min-h-[60vh] flex items-center justify-center text-slate-500">{error}</div>
    return <div className="min-h-[70vh] mx-6">
        {paymentNotice && <p role="status" className="mx-auto mt-8 max-w-5xl rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">{paymentNotice}</p>}
        {orders.length ? <div className="my-20 max-w-7xl mx-auto">
            <PageTitle heading="My Orders" text={`Showing total ${orders.length} orders`} linkText="Go to home"/>
            <table className="w-full max-w-5xl text-slate-500 table-auto border-separate border-spacing-y-8 border-spacing-x-4">
                <thead><tr className="max-sm:text-sm text-slate-600 max-md:hidden"><th className="text-left">Product</th><th className="text-center">Total Price</th><th className="text-left">Address</th><th className="text-left">Status</th></tr></thead>
                <tbody>{orders.map(order=><OrderItem order={order} key={order.id}/>)}</tbody>
            </table><Requests view="buyer" orders={orders}/>
        </div> : <div className="min-h-[70vh] flex items-center justify-center text-slate-500"><h1 className="text-2xl sm:text-3xl font-semibold">You have no orders yet</h1></div>}
    </div>
}
