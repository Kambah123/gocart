'use client'
import { Suspense, useEffect, useState } from "react"
import ProductCard from "@/components/ProductCard"
import { MoveLeftIcon, SearchIcon, SparklesIcon } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { PRODUCT_CATEGORIES } from "@/lib/catalog/categories"

function ShopContent() {
    const searchParams = useSearchParams()
    const router = useRouter()

    const urlSearch = searchParams.get("search") || ""
    const urlCategory = searchParams.get("category") || ""

    const [search, setSearch] = useState(urlSearch)
    const [category, setCategory] = useState(urlCategory)
    const [products, setProducts] = useState([])
    const [featuredStores, setFeaturedStores] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    // Keep the input in sync when the navbar search changes the URL.
    useEffect(() => { setSearch(urlSearch) }, [urlSearch])
    useEffect(() => { setCategory(urlCategory) }, [urlCategory])

    useEffect(() => {
        let active = true
        fetch("/api/stores?featured=1", { cache: "no-store" })
            .then(response => response.json())
            .then(data => { if (active) setFeaturedStores(data.stores || []) })
            .catch(() => { if (active) setFeaturedStores([]) })
        return () => { active = false }
    }, [])

    // Search runs on the server, so it covers the whole catalogue rather than
    // only the products already loaded in the browser.
    useEffect(() => {
        let active = true
        const timer = setTimeout(async () => {
            setLoading(true)
            setError("")
            try {
                const params = new URLSearchParams()
                if (search.trim()) params.set("search", search.trim())
                if (category) params.set("category", category)
                params.set("limit", "60")
                const response = await fetch(`/api/products?${params}`, { cache: "no-store" })
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || "Unable to load products.")
                if (active) setProducts(data.products || [])
            } catch (loadError) {
                if (active) setError(loadError.message)
            } finally {
                if (active) setLoading(false)
            }
        }, 300)
        return () => { active = false; clearTimeout(timer) }
    }, [search, category])

    const clearAll = () => {
        setSearch("")
        setCategory("")
        router.replace("/shop")
    }

    const hasFilters = Boolean(search || category)

    return <div className="min-h-[70vh] mx-6"><div className="max-w-7xl mx-auto">
        <div className="my-6 flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl text-slate-500 flex items-center gap-2">{hasFilters && <MoveLeftIcon size={20} onClick={clearAll} className="cursor-pointer" />} All <span className="text-slate-700 font-medium">Products</span></h1>
            <label className="flex w-full max-w-xs items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-600">
                <SearchIcon size={16} />
                <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search the marketplace" className="w-full bg-transparent outline-none placeholder-slate-500" aria-label="Search products" />
            </label>
        </div>

        {featuredStores.length > 0 && <div className="mb-6 rounded-lg border border-emerald-100 bg-emerald-50/60 p-4">
            <p className="mb-3 flex items-center gap-1 text-sm font-medium text-emerald-800"><SparklesIcon size={15} /> Featured local stores</p>
            <div className="flex flex-wrap gap-2">{featuredStores.map(store => (
                <Link key={store.id} href={`/shop/${store.username}`} className="rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-[#00502E] hover:text-[#00502E]">
                    {store.name} <span className="text-xs text-slate-400">@{store.username}</span>
                </Link>
            ))}</div>
        </div>}

        <div className="mb-6 flex flex-wrap gap-2 text-sm">
            <button onClick={() => setCategory("")} className={`rounded-full border px-3 py-1.5 ${category === "" ? "border-[#00502E] bg-emerald-50 text-[#00502E]" : "border-slate-200 text-slate-600"}`}>All categories</button>
            {PRODUCT_CATEGORIES.map(option => (
                <button key={option} onClick={() => setCategory(option === category ? "" : option)} className={`rounded-full border px-3 py-1.5 ${category === option ? "border-[#00502E] bg-emerald-50 text-[#00502E]" : "border-slate-200 text-slate-600"}`}>{option}</button>
            ))}
        </div>

        {loading
            ? <p className="py-16 text-center text-slate-500">Loading products...</p>
            : error
                ? <p className="py-16 text-center text-red-700">{error}</p>
                : products.length
                    ? <div className="grid grid-cols-2 sm:flex flex-wrap gap-6 xl:gap-12 mx-auto mb-32">{products.map(product => <ProductCard key={product.id} product={product} />)}</div>
                    : <p className="py-16 text-center text-slate-500">{hasFilters ? "No products match your search yet." : "No products found yet. Check back as local sellers join KebbiMart."}</p>}
    </div></div>
}

export default function Shop() {
    return <Suspense fallback={<div>Loading shop...</div>}><ShopContent /></Suspense>
}
