'use client'
import { useEffect, useState } from "react"
import Loading from "@/components/Loading"
import { toast } from "react-hot-toast"
import { PRODUCT_CATEGORIES } from "@/lib/catalog/categories"

const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₦"

const emptyForm = { name: "", description: "", category: "", mrp: "", price: "" }

export default function StoreManageProducts() {
    const [loading, setLoading] = useState(true)
    const [products, setProducts] = useState([])
    const [busy, setBusy] = useState("")
    const [editing, setEditing] = useState(null)
    const [form, setForm] = useState(emptyForm)
    const [files, setFiles] = useState([])
    const [previews, setPreviews] = useState([])
    const [saving, setSaving] = useState(false)

    const fetchProducts = async () => {
        try {
            const response = await fetch("/api/me/products", { cache: "no-store" })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to load products.")
            setProducts(data.products || [])
        } catch (error) { toast.error(error.message) }
        finally { setLoading(false) }
    }

    useEffect(() => { fetchProducts() }, [])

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

    const openEditor = (product) => {
        setEditing(product)
        setForm({ name: product.name, description: product.description, category: product.category, mrp: String(product.mrp), price: String(product.price), stock: String(product.stock) })
        setFiles([])
        setPreviews([])
    }

    const closeEditor = () => {
        previews.forEach(url => URL.revokeObjectURL(url))
        setEditing(null)
        setFiles([])
        setPreviews([])
        setForm(emptyForm)
    }

    const onFilesChosen = (event) => {
        const chosen = Array.from(event.target.files || []).slice(0, 5)
        setFiles(chosen)
        setPreviews(chosen.map(file => URL.createObjectURL(file)))
    }

    const save = async (event) => {
        event.preventDefault()
        if (!editing) return
        setSaving(true)
        try {
            let images
            if (files.length) {
                images = []
                for (const file of files) {
                    const uploadForm = new FormData()
                    uploadForm.append("file", file)
                    uploadForm.append("purpose", "products")
                    const uploadResponse = await fetch("/api/uploads", { method: "POST", body: uploadForm })
                    const uploadData = await uploadResponse.json()
                    if (!uploadResponse.ok) throw new Error(uploadData.error || "Image upload failed.")
                    images.push(uploadData.image.url)
                }
            }

            const response = await fetch(`/api/products/${editing.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: form.name,
                    description: form.description,
                    category: form.category,
                    mrp: Number(form.mrp),
                    price: Number(form.price),
                    ...(Number(form.stock) !== editing.stock ? { stock: Number(form.stock), previousStock: editing.stock } : {}),
                    ...(images ? { images } : {}),
                }),
            })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to save this product.")
            setProducts(items => items.map(item => item.id === editing.id ? data.product : item))
            toast.success("Product updated.")
            closeEditor()
        } catch (error) {
            toast.error(error.message)
        } finally {
            setSaving(false)
        }
    }

    const remove = async (product) => {
        if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return
        setBusy(product.id)
        try {
            const response = await fetch(`/api/products/${product.id}`, { method: "DELETE" })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to delete this product.")
            setProducts(items => items.filter(item => item.id !== product.id))
            toast.success("Product deleted.")
        } catch (error) { toast.error(error.message) }
        finally { setBusy("") }
    }

    if (loading) return <Loading />

    return <>
        <h1 className="text-2xl text-slate-800 font-semibold mb-5">Manage products</h1>
        {products.length === 0 ? <p className="text-slate-500 border rounded-lg p-6">You have not added any products yet.</p> : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Product</th><th className="p-3">Listed</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Actions</th></tr></thead>
                    <tbody>{products.map(product => <tr key={product.id} className="border-t">
                        <td className="p-3"><div className="flex items-center gap-3"><img src={product.images?.[0] || "https://placehold.co/80"} alt="" className="w-12 h-12 rounded object-cover" /><span className="font-medium text-slate-800">{product.name}</span>{product.isFeatured && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700">Featured</span>}</div></td>
                        <td className="p-3">{currency}{Number(product.mrp).toLocaleString("en-NG")}</td><td className="p-3">{currency}{Number(product.price).toLocaleString("en-NG")}</td>
                        <td className="p-3"><p className="text-sm font-medium">{product.stock ? product.stock + " available" : "Sold out"}</p>{product.adminHidden ? <strong className="text-amber-800">Restricted by admin</strong> : <button disabled={busy === product.id} onClick={() => toggleStock(product)} className={product.inStock ? "text-green-700" : "text-red-600"}>{busy === product.id ? "Saving..." : product.inStock ? "Hide listing" : "Show listing"}</button>}</td>
                        <td className="p-3"><div className="flex gap-3 text-xs font-medium">
                            <button onClick={() => openEditor(product)} className="rounded border border-slate-200 px-3 py-1.5 text-slate-700">Edit</button>
                            <button disabled={busy === product.id} onClick={() => remove(product)} className="rounded border border-red-200 px-3 py-1.5 text-red-600 disabled:opacity-50">Delete</button>
                        </div></td>
                    </tr>)}</tbody>
                </table>
            </div>
        )}

        {editing && (
            <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-label="Edit product">
                <form onSubmit={save} className="mt-10 w-full max-w-2xl rounded-xl bg-white p-6 text-slate-600 shadow-xl">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-semibold text-slate-800">Edit product</h2>
                        <button type="button" onClick={closeEditor} className="text-sm text-slate-500">Close</button>
                    </div>

                    <label className="mt-4 block text-sm">Product name<input required maxLength={120} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label>
                    <label className="mt-3 block text-sm">Description<textarea required maxLength={5000} rows={4} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label>
                    <div className="mt-3 grid grid-cols-2 gap-4">
                        <label className="text-sm">Listed price (₦)<input required min="1" step="0.01" type="number" value={form.mrp} onChange={event => setForm({ ...form, mrp: event.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label>
                        <label className="text-sm">Selling price (₦)<input required min="1" step="0.01" type="number" value={form.price} onChange={event => setForm({ ...form, price: event.target.value })} className="mt-1 w-full rounded-lg border p-3" /></label>
                    </div>
                    <label className="mt-3 block text-sm">Available units (excluding reserved orders)<input type="number" required min="0" max="1000000" step="1" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})} className="mt-1 block w-full rounded-lg border p-3"/></label>
                    <label className="mt-3 block text-sm">Category<select required value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} className="mt-1 w-full rounded-lg border p-3"><option value="">Choose category</option>{PRODUCT_CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label>
                    <label className="mt-3 block text-sm">Replace images (optional, up to 5)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={onFilesChosen} className="mt-1 block w-full text-sm" /></label>
                    <div className="mt-2 flex flex-wrap gap-2">{(previews.length ? previews : editing.images || []).map((src, index) => <img key={index} src={src} alt="" className="h-16 w-16 rounded border object-cover" />)}</div>

                    <div className="mt-6 flex justify-end gap-3">
                        <button type="button" onClick={closeEditor} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">Cancel</button>
                        <button disabled={saving} className="rounded-lg bg-[#00502E] px-5 py-2 text-sm font-medium text-white disabled:opacity-50">{saving ? "Saving..." : "Save changes"}</button>
                    </div>
                </form>
            </div>
        )}
    </>
}
