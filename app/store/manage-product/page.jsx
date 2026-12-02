'use client'
import { useEffect, useState } from "react"
import Loading from "@/components/Loading"
import { toast } from "react-hot-toast"

const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₦"

export default function StoreManageProducts() {
    const [loading, setLoading] = useState(true)
    const [products, setProducts] = useState([])
    const [busy, setBusy] = useState("")

    const fetchProducts = async () => {
        try {
            const response = await fetch("/api/me/products", { cache: "no-store" })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to load products.")
            setProducts(data.products || [])
        } catch (error) { toast.error(error.message) }
        finally { setLoading(false) }
    }

    const toggleStock = async (product) => {
        setBusy(product.id)
        try {
            const response = await fetch(`/api/products/${product.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inStock: !product.inStock }) })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to update stock.")
            setProducts(items => items.map(item => item.id === product.id ? data.product : item))
        } catch (error) { toast.error(error.message) }
        finally { setBusy("") }
    }

    useEffect(() => { fetchProducts() }, [])
    if (loading) return <Loading />

    return <>
        <h1 className="text-2xl text-slate-800 font-semibold mb-5">Manage products</h1>
        {products.length === 0 ? <p className="text-slate-500 border rounded-lg p-6">You haven&apos;t added any products yet.</p> : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Product</th><th className="p-3">Listed</th><th className="p-3">Price</th><th className="p-3">Stock</th></tr></thead>
                    <tbody>{products.map(product=><tr key={product.id} className="border-t">
                        <td className="p-3"><div className="flex items-center gap-3"><img src={product.images?.[0] || "https://placehold.co/80"} alt="" className="w-12 h-12 rounded object-cover"/><span className="font-medium text-slate-800">{product.name}</span></div></td>
                        <td className="p-3">{currency}{Number(product.mrp).toLocaleString("en-NG")}</td><td className="p-3">{currency}{Number(product.price).toLocaleString("en-NG")}</td>
                        <td className="p-3"><button disabled={busy===product.id} onClick={()=>toggleStock(product)} className={product.inStock?"text-green-700":"text-red-600"}>{busy===product.id?"Saving...":product.inStock?"In stock":"Out of stock"}</button></td>
                    </tr>)}</tbody>
                </table>
            </div>
        )}
    </>
}
