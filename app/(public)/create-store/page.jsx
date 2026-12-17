'use client'
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Loading from "@/components/Loading"
import { toast } from "react-hot-toast"

export default function CreateStore() {
    const router = useRouter()
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [logoFile, setLogoFile] = useState(null)
    const [logoPreview, setLogoPreview] = useState("")
    const [existingStore, setExistingStore] = useState(null)
    const [storeInfo, setStoreInfo] = useState({ name: "", username: "", description: "", email: "", contact: "", address: "" })

    useEffect(() => {
        let active = true
        fetch("/api/me/store", { cache: "no-store" }).then(async (response) => {
            if (response.status === 401) return
            const data = await response.json()
            if (response.ok && active) setExistingStore(data.store)
        }).catch(() => {}).finally(() => { if (active) setLoading(false) })
        return () => { active = false }
    }, [])

    const onSubmitHandler = async (e) => {
        e.preventDefault()
        setSubmitting(true)
        try {
            let logo = ""
            if (logoFile) {
                const uploadForm = new FormData()
                uploadForm.append("file", logoFile)
                uploadForm.append("purpose", "storefronts")
                const uploadResponse = await fetch("/api/uploads", { method: "POST", body: uploadForm })
                const uploadData = await uploadResponse.json()
                if (!uploadResponse.ok) throw new Error(uploadData.error || "Store logo upload failed.")
                logo = uploadData.image.url
            }
            const response = await fetch("/api/stores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...storeInfo, ...(logo ? { logo } : {}) }) })
            const data = await response.json()
            if (!response.ok) throw new Error(data.error || "Unable to submit your store.")
            setExistingStore(data.store)
            toast.success("Your store application has been submitted.")
        } catch (error) {
            toast.error(error.message || "Unable to submit your store.")
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) return <Loading />
    if (existingStore) return (
        <main className="mx-6 min-h-[70vh] my-16 max-w-3xl mx-auto">
            <h1 className="text-3xl font-semibold text-slate-800">Your seller application</h1>
            <div className="mt-6 rounded-xl border border-slate-200 p-6">
                <p className="font-semibold text-lg">{existingStore.name}</p>
                <p className="text-slate-500 mt-1">Store username: @{existingStore.username}</p>
                <p className="mt-4 text-sm">Status: <strong className="capitalize">{existingStore.status}</strong></p>
                <p className="text-sm text-slate-500 mt-2">{existingStore.isActive ? "Your store is live." : existingStore.status === "rejected" ? "Your application was declined. Contact KebbiMart for help." : existingStore.status === "suspended" ? "Your store is suspended. Contact KebbiMart for help." : "Your store is awaiting review. You can access seller tools once it is approved."}</p>
            </div>
        </main>
    )

    return (
        <main className="mx-6 min-h-[70vh] my-16">
            <form onSubmit={onSubmitHandler} className="max-w-3xl mx-auto flex flex-col items-start gap-3 text-slate-600">
                <h1 className="text-3xl text-slate-800 font-semibold">Open your KebbiMart store</h1>
                <p className="max-w-xl text-sm leading-6">Tell us about your business. After approval, shoppers will see your business email and store address. Use public business details.</p>
                <label className="mt-6 block w-full text-sm">Store logo (optional, JPEG/PNG/WebP/AVIF, max 4 MB)
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e => { const file=e.target.files?.[0] || null; setLogoFile(file); setLogoPreview(file ? URL.createObjectURL(file) : "") }} className="mt-2 block w-full text-sm" />
                    {logoPreview && <img src={logoPreview} alt="Store logo preview" className="mt-3 h-24 w-24 rounded-xl border object-cover" />}
                </label>
                <div className="mt-6 w-full grid sm:grid-cols-2 gap-4">
                    <label className="text-sm">Store name<input required maxLength={100} value={storeInfo.name} onChange={e => setStoreInfo({...storeInfo,name:e.target.value})} className="mt-1 w-full border rounded-lg p-3" placeholder="e.g. Musa Gadgets"/></label>
                    <label className="text-sm">Store username<input required minLength={3} maxLength={40} pattern="[A-Za-z0-9-]+" value={storeInfo.username} onChange={e => setStoreInfo({...storeInfo,username:e.target.value.toLowerCase()})} className="mt-1 w-full border rounded-lg p-3" placeholder="e.g. musa-gadgets"/></label>
                    <label className="text-sm sm:col-span-2">Business description<textarea required maxLength={1500} rows={4} value={storeInfo.description} onChange={e => setStoreInfo({...storeInfo,description:e.target.value})} className="mt-1 w-full border rounded-lg p-3" placeholder="What do you sell?"/></label>
                    <label className="text-sm">Business email<input required type="email" value={storeInfo.email} onChange={e => setStoreInfo({...storeInfo,email:e.target.value})} className="mt-1 w-full border rounded-lg p-3"/></label>
                    <label className="text-sm">Phone number<input required value={storeInfo.contact} onChange={e => setStoreInfo({...storeInfo,contact:e.target.value})} className="mt-1 w-full border rounded-lg p-3" placeholder="+234..."/></label>
                    <label className="text-sm sm:col-span-2">Business address<textarea required rows={3} value={storeInfo.address} onChange={e => setStoreInfo({...storeInfo,address:e.target.value})} className="mt-1 w-full border rounded-lg p-3" placeholder="Area, town/city, Kebbi State"/></label>
                </div>
                <button disabled={submitting} className="mt-4 rounded-lg bg-[#00502E] px-7 py-3 text-white disabled:opacity-50">{submitting ? "Submitting..." : "Submit seller application"}</button>
            </form>
        </main>
    )
}
