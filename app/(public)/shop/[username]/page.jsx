'use client'
import ProductCard from "@/components/ProductCard"
import { useParams } from "next/navigation"
import { useEffect, useState } from "react"
import { MailIcon, MapPinIcon } from "lucide-react"
import Loading from "@/components/Loading"

export default function StoreShop() {
    const { username } = useParams()
    const [products, setProducts] = useState([])
    const [storeInfo, setStoreInfo] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    useEffect(() => {
        let active = true
        fetch(`/api/stores?username=${encodeURIComponent(username)}`, { cache: "no-store" })
            .then(async response => {
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || "Store not found.")
                if (active) { setStoreInfo(data.store); setProducts(data.store.Product || []) }
            })
            .catch(error => { if (active) setError(error.message) })
            .finally(() => { if (active) setLoading(false) })
        return () => { active = false }
    }, [username])

    if (loading) return <Loading />
    if (error || !storeInfo) return <div className="min-h-[60vh] flex items-center justify-center text-slate-500">{error || "Store not found."}</div>

    return <div className="min-h-[70vh] mx-6">
        <div className="max-w-7xl mx-auto bg-slate-50 rounded-xl p-6 md:p-10 mt-6 flex flex-col md:flex-row items-center gap-6">
            <img src={storeInfo.logo || "https://placehold.co/256x256?text=Store"} alt={storeInfo.name} className="size-32 sm:size-38 object-cover border-2 border-slate-100 rounded-md"/>
            <div className="text-center md:text-left">
                <h1 className="text-3xl font-semibold text-slate-800">{storeInfo.name}</h1>
                <p className="text-sm text-slate-600 mt-2 max-w-lg">{storeInfo.description}</p>
                <div className="space-y-2 text-sm text-slate-500 mt-4">
                    <div className="flex items-center"><MapPinIcon className="w-4 h-4 mr-2"/><span>{storeInfo.address}</span></div>
                    <div className="flex items-center"><MailIcon className="w-4 h-4 mr-2"/><span>{storeInfo.email}</span></div>
                </div>
            </div>
        </div>
        <div className="max-w-7xl mx-auto mb-40">
            <h2 className="text-2xl mt-12">Products from {storeInfo.name}</h2>
            {products.length ? <div className="mt-5 grid grid-cols-2 sm:flex flex-wrap gap-6 xl:gap-12">{products.map(product=><ProductCard key={product.id} product={product}/>)}</div> : <p className="mt-5 text-slate-500">This store has not listed any products yet.</p>}
        </div>
    </div>
}
