'use client'
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "react-hot-toast"
import { PRODUCT_CATEGORIES as categories } from "@/lib/catalog/categories"

export default function StoreAddProduct() {
    const router = useRouter()
    const [images, setImages] = useState([])
    const [previews, setPreviews] = useState([])
    const [productInfo, setProductInfo] = useState({ name: "", description: "", mrp: "", price: "", category: "", stock: "" })
    const [loading, setLoading] = useState(false)

    const onSubmitHandler = async (e) => {
        e.preventDefault()
        if (!images.length) return toast.error("Add at least one product image.")
        setLoading(true)
        try {
            const uploaded = []
            for (const file of images) {
                const form = new FormData()
                form.append("file", file)
                form.append("purpose", "products")
                const response = await fetch("/api/uploads", { method: "POST", body: form })
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || "Image upload failed. Please try again.")
                uploaded.push(data.image.url)
            }
            const storeResponse = await fetch("/api/me/store")
            const storeData = await storeResponse.json()
            if (!storeResponse.ok || !storeData.store) throw new Error(storeData.error || "Your seller profile was not found.")
            const response = await fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...productInfo, stock: Number(productInfo.stock), mrp: Number(productInfo.mrp), price: Number(productInfo.price), images: uploaded, storeId: storeData.store.id }) })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to add product.")
            toast.success("Product added to your store.")
            router.push("/store/manage-product")
        } catch (error) {
            toast.error(error.message || "Unable to add product.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={onSubmitHandler} className="text-slate-600 mb-28 max-w-3xl">
            <h1 className="text-2xl text-slate-800 font-semibold">Add a product</h1>
            <p className="mt-6 text-sm">Product images (up to 5, max 4 MB each)</p>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={e => { const chosen=Array.from(e.target.files||[]).slice(0,5); setImages(chosen); setPreviews(chosen.map(file=>URL.createObjectURL(file))) }} className="mt-2 block text-sm"/>
            <div className="flex gap-3 mt-3 flex-wrap">{previews.map((src,i)=><img key={i} src={src} alt="" className="w-20 h-20 rounded-lg object-cover border"/>)}</div>
            <label className="block mt-6 text-sm">Product name<input required maxLength={120} value={productInfo.name} onChange={e=>setProductInfo({...productInfo,name:e.target.value})} className="mt-1 w-full border rounded-lg p-3"/></label>
            <label className="block mt-4 text-sm">Description<textarea required maxLength={5000} rows={5} value={productInfo.description} onChange={e=>setProductInfo({...productInfo,description:e.target.value})} className="mt-1 w-full border rounded-lg p-3"/></label>
            <div className="grid grid-cols-2 gap-4 mt-4">
                <label className="text-sm">Listed price (₦)<input required min="1" type="number" step="0.01" value={productInfo.mrp} onChange={e=>setProductInfo({...productInfo,mrp:e.target.value})} className="mt-1 w-full border rounded-lg p-3"/></label>
                <label className="text-sm">Selling price (₦)<input required min="1" type="number" step="0.01" value={productInfo.price} onChange={e=>setProductInfo({...productInfo,price:e.target.value})} className="mt-1 w-full border rounded-lg p-3"/></label>
            </div>
            <label className="block mt-4 text-sm">Available units<input required min="0" max="1000000" step="1" type="number" value={productInfo.stock} onChange={e=>setProductInfo({...productInfo,stock:e.target.value})} className="mt-1 w-full border rounded-lg p-3"/></label>
            <p className="mt-1 text-xs">Enter 0 to keep this product off the shelf until it arrives.</p>
            <label className="block mt-4 text-sm">Category<select required value={productInfo.category} onChange={e=>setProductInfo({...productInfo,category:e.target.value})} className="mt-1 w-full border rounded-lg p-3"><option value="">Choose category</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
            <button disabled={loading} className="mt-7 rounded-lg bg-[#00502E] text-white px-7 py-3 disabled:opacity-50">{loading ? "Saving product..." : "Add product"}</button>
        </form>
    )
}
