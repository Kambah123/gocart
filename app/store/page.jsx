'use client'
import Loading from "@/components/Loading"
import { CircleDollarSignIcon, ShoppingBasketIcon, StarIcon, TagsIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "react-hot-toast"

const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₦"

export default function Dashboard() {
    const [loading, setLoading] = useState(true)
    const [data, setData] = useState({ store: null, totalProducts: 0, totalOrders: 0, paidOrders: 0, unpaidOrders: 0, grossEarnings: 0, commission: 0, totalEarnings: 0, commissionRatePercent: 10, ratings: [] })
    useEffect(() => {
        fetch("/api/me/dashboard", { cache: "no-store" }).then(async r => {
            const result = await r.json()
            if (!r.ok) throw new Error(result.error || "Unable to load dashboard.")
            setData(result)
        }).catch(e => toast.error(e.message)).finally(() => setLoading(false))
    }, [])
    if (loading) return <Loading />
    const cards = [
        { title: "Total Products", value: data.totalProducts, icon: ShoppingBasketIcon },
        { title: "Gross sales (paid)", value: currency + Number(data.grossEarnings).toLocaleString("en-NG"), icon: CircleDollarSignIcon },
        { title: `Commission (${data.commissionRatePercent}%)`, value: "−" + currency + Number(data.commission).toLocaleString("en-NG"), icon: CircleDollarSignIcon },
        { title: "Net earnings", value: currency + Number(data.totalEarnings).toLocaleString("en-NG"), icon: CircleDollarSignIcon },
        { title: "Orders", value: `${data.totalOrders} (${data.unpaidOrders} unpaid)`, icon: TagsIcon },
        { title: "Total Ratings", value: data.ratings.length, icon: StarIcon },
    ]
    return <div className="text-slate-600 mb-28">
        <h1 className="text-2xl text-slate-800 font-semibold">Seller dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Net earnings are paid product sales minus KebbiMart commission. Delivery fees belong to KebbiMart and are excluded.</p>
        {data.store && !data.store.isActive && <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Your store application is {data.store.status}. Product publishing will be available after approval.</p>}
        <div className="flex flex-wrap gap-5 my-10">{cards.map(({title,value,icon:Icon})=><div key={title} className="flex items-center gap-8 border border-slate-200 p-4 rounded-lg"><div><p className="text-xs">{title}</p><b className="text-2xl text-slate-800">{value}</b></div><Icon size={34} className="text-slate-400"/></div>)}</div>
        <h2 className="font-semibold text-slate-800">Recent reviews</h2>
        {data.ratings.length ? data.ratings.map(review=><div key={review.id} className="border-b py-4 text-sm"><b>{review.user.name}</b><span className="ml-3 text-amber-600">{review.rating}/5</span><p className="mt-1">{review.review}</p><p className="text-xs text-slate-400 mt-1">{review.product?.name}</p></div>) : <p className="text-sm text-slate-500 mt-3">No reviews yet.</p>}
    </div>
}
