'use client'
import { useCallback, useEffect, useState } from "react"
import Loading from "@/components/Loading"
import { toast } from "react-hot-toast"

const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₦"

export default function AdminProducts() {
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [busy, setBusy] = useState("")
    const [search, setSearch] = useState("")
    const [visibility, setVisibility] = useState("")
    const [featured, setFeatured] = useState("")

    const load = useCallback(async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (search.trim()) params.set("search", search.trim())
            if (visibility) params.set("visibility", visibility)
            if (featured) params.set("featured", "1")
            const response = await fetch(`/api/admin/products?${params}`, { cache: "no-store" })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to load products.")
            setProducts(data.products || [])
        } catch (error) {
            toast.error(error.message)
        } finally {
            setLoading(false)
        }
    }, [search, visibility, featured])

    useEffect(() => {
        const timer = setTimeout(load, 250)
        return () => clearTimeout(timer)
    }, [load])

    const toggleVisibility = async (product) => {
        setBusy(product.id)
        try {
            const response = await fetch(`/api/products/${product.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ adminHidden: !product.adminHidden }),
            })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to update this listing.")
            setProducts(items => items.map(item => (item.id === product.id ? { ...item, adminHidden: data.product.adminHidden } : item)))
            toast.success(data.product.adminHidden ? "Listing restricted." : "Restriction lifted.")
        } catch (error) {
            toast.error(error.message)
        } finally {
            setBusy("")
        }
    }

    const toggleFeatured = async (product) => {
        setBusy(product.id)
        try {
            const response = await fetch(`/api/products/${product.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isFeatured: !product.isFeatured }),
            })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to update featured status.")
            setProducts(items => items.map(item => (item.id === product.id ? { ...item, isFeatured: data.product.isFeatured } : item)))
            toast.success(data.product.isFeatured ? "Product is now featured." : "Product is no longer featured.")
        } catch (error) {
            toast.error(error.message)
        } finally {
            setBusy("")
        }
    }

    return <div className="text-slate-600 mb-28">
        <h1 className="text-2xl text-slate-800 font-semibold">Product listings</h1>
        <p className="mt-1 text-sm text-slate-500">Hiding a listing removes it from the storefront without deleting the vendor&apos;s data or order history.</p>

        <div className="my-5 flex flex-wrap items-center gap-3 text-sm">
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search product or store" className="w-64 rounded-lg border border-slate-300 p-2" />
            {[{ key: "", label: "All" }, { key: "live", label: "Live" }, { key: "hidden", label: "Hidden" }].map(option => (
                <button key={option.key || "all"} onClick={() => setVisibility(option.key)} className={`rounded-full border px-3 py-1 ${visibility === option.key ? "border-[#00502E] bg-emerald-50 text-[#00502E]" : "border-slate-200 text-slate-600"}`}>{option.label}</button>
            ))}
            <button onClick={() => setFeatured(value => value ? "" : "1")} className={`rounded-full border px-3 py-1 ${featured ? "border-[#00502E] bg-emerald-50 text-[#00502E]" : "border-slate-200 text-slate-600"}`}>Featured only</button>
            <span className="text-xs text-slate-400">{products.length} shown</span>
        </div>

        {loading ? <Loading /> : products.length ? <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50"><tr>{["Product", "Store", "Price", "Orders", "Ratings", "Visibility", "Featured", "Action"].map(x => <th key={x} className="whitespace-nowrap p-3">{x}</th>)}</tr></thead>
            <tbody>{products.map(product => <tr key={product.id} className="border-t align-top">
                <td className="p-3">
                    <div className="flex items-center gap-3">
                        <img src={product.images?.[0] || "https://placehold.co/64"} alt="" className="h-10 w-10 rounded object-cover" />
                        <div><p className="font-medium text-slate-800">{product.name}</p><p className="text-xs text-slate-500">{product.category}</p></div>
                    </div>
                </td>
                <td className="p-3">{product.store?.name}<p className="text-xs text-slate-500">@{product.store?.username} · {product.store?.status}</p></td>
                <td className="whitespace-nowrap p-3">{currency}{Number(product.price).toLocaleString("en-NG")}</td>
                <td className="p-3">{product._count?.orderItems ?? 0}</td>
                <td className="p-3">{product._count?.rating ?? 0}</td>
                <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs ${!product.adminHidden && product.inStock && product.stock && product.store.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{product.adminHidden ? "Restricted" : product.inStock && product.stock && product.store.isActive ? "Live" : "Unavailable"}</span></td>
                <td className="p-3"><button disabled={busy === product.id} onClick={() => toggleFeatured(product)} className={`rounded-full px-2 py-0.5 text-xs ${product.isFeatured ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{busy === product.id ? "Saving..." : product.isFeatured ? "Featured" : "Standard"}</button></td>
                <td className="p-3"><button disabled={busy === product.id} onClick={() => toggleVisibility(product)} className={`rounded-lg px-3 py-2 text-xs font-medium text-white disabled:opacity-50 ${product.adminHidden ? "bg-slate-600" : "bg-[#00502E]"}`}>{busy === product.id ? "Saving..." : product.adminHidden ? "Lift restriction" : "Restrict"}</button></td>
            </tr>)}</tbody>
        </table></div> : <p className="rounded-lg border p-6 text-slate-500">No products match this filter.</p>}
    </div>
}
