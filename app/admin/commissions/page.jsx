'use client'
import Loading from "@/components/Loading"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"

const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₦"
const money = value => currency + Number(value || 0).toLocaleString("en-NG")

export default function AdminCommissions() {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetch("/api/admin/commissions", { cache: "no-store" })
            .then(async response => {
                const result = await response.json()
                if (!response.ok) throw new Error(result.error || "Unable to load commission ledger.")
                setData(result)
            })
            .catch(error => toast.error(error.message))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <Loading />

    const totals = data?.totals || {}
    const cards = [
        { title: "Commission rate", value: `${data?.commissionRatePercent ?? 0}%` },
        { title: "KebbiMart commission", value: money(totals.commission) },
        { title: "Vendor net payouts", value: money(totals.vendorNet) },
        { title: "Delivery fees", value: money(totals.deliveryFees) },
    ]

    return <div className="text-slate-600 mb-28">
        <h1 className="text-2xl text-slate-800 font-semibold">Commission ledger</h1>
        <p className="mt-1 text-sm text-slate-500">Commission is calculated on paid product sales only. Delivery fees remain separate marketplace income.</p>

        <div className="my-6 flex flex-wrap gap-4">{cards.map(card => <div key={card.title} className="rounded-lg border border-slate-200 p-4"><p className="text-xs">{card.title}</p><b className="text-xl text-slate-800">{card.value}</b></div>)}</div>

        <h2 className="mb-3 font-semibold text-slate-800">By store</h2>
        {data?.byStore?.length ? <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50"><tr>{["Store", "Paid orders", "Product revenue", "Commission", "Vendor net", "Delivery fees"].map(x => <th key={x} className="whitespace-nowrap p-3">{x}</th>)}</tr></thead>
            <tbody>{data.byStore.map(row => <tr key={row.store?.id || "unknown"} className="border-t">
                <td className="p-3"><b>{row.store?.name || "Unknown store"}</b><p className="text-xs text-slate-500">@{row.store?.username || "unknown"}</p></td>
                <td className="p-3">{row.orders}</td>
                <td className="p-3">{money(row.productRevenue)}</td>
                <td className="p-3">{money(row.commission)}</td>
                <td className="p-3">{money(row.vendorNet)}</td>
                <td className="p-3">{money(row.deliveryFees)}</td>
            </tr>)}</tbody>
        </table></div> : <p className="rounded-lg border p-6 text-slate-500">No paid orders yet.</p>}

        <h2 className="mb-3 mt-10 font-semibold text-slate-800">Order ledger</h2>
        {data?.ledger?.length ? <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50"><tr>{["Order", "Date", "Store", "Product revenue", "Commission", "Vendor net", "Payment"].map(x => <th key={x} className="whitespace-nowrap p-3">{x}</th>)}</tr></thead>
            <tbody>{data.ledger.map(row => <tr key={row.orderId} className="border-t">
                <td className="p-3 font-mono text-xs">{row.orderId}</td>
                <td className="p-3">{new Date(row.date).toLocaleDateString()}</td>
                <td className="p-3">{row.store?.name || "Unknown"}</td>
                <td className="p-3">{money(row.productRevenue)}</td>
                <td className="p-3">{money(row.commission)}</td>
                <td className="p-3">{money(row.vendorNet)}</td>
                <td className="p-3">{row.paymentMethod}{row.paymentReference ? <p className="text-xs text-slate-400">{row.paymentReference}</p> : null}</td>
            </tr>)}</tbody>
        </table></div> : <p className="rounded-lg border p-6 text-slate-500">No paid orders yet.</p>}
    </div>
}
