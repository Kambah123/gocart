'use client'

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import Loading from "@/components/Loading"
import { UserRound, Package, Store, ShieldCheck, Camera } from "lucide-react"
import { toast } from "react-hot-toast"

export default function ProfilePage() {
    const router = useRouter()
    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState("")
    const [preview, setPreview] = useState("")

    useEffect(() => {
        let active = true
        fetch("/api/me/profile", { cache: "no-store" })
            .then(async response => {
                const data = await response.json()
                if (response.status === 401) {
                    router.replace("/sign-in?redirect_url=%2Fprofile")
                    return
                }
                if (!response.ok) throw new Error(data.error || "Unable to load your profile.")
                if (active) setProfile(data.user)
            })
            .catch(error => { if (active) setError(error.message) })
            .finally(() => { if (active) setLoading(false) })
        return () => { active = false }
    }, [router])

    const onImageChange = async (event) => {
        const file = event.target.files?.[0]
        if (!file) return
        if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
            toast.error("Choose a JPEG, PNG, WebP, or AVIF image.")
            event.target.value = ""
            return
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error("Profile picture must be 5 MB or smaller.")
            event.target.value = ""
            return
        }

        const localPreview = URL.createObjectURL(file)
        setPreview(localPreview)
        setUploading(true)
        try {
            const form = new FormData()
            form.append("file", file)
            form.append("purpose", "profiles")
            const uploadResponse = await fetch("/api/uploads", { method: "POST", body: form })
            const uploadData = await uploadResponse.json()
            if (!uploadResponse.ok) throw new Error(uploadData.error || "Image upload failed.")

            const saveResponse = await fetch("/api/me/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ image: uploadData.image.url }),
            })
            const saveData = await saveResponse.json()
            if (!saveResponse.ok) throw new Error(saveData.error || "Unable to save profile picture.")
            setProfile(saveData.user)
            setPreview("")
            toast.success("Profile picture updated.")
            window.dispatchEvent(new Event("kebbimart:auth-changed"))
        } catch (uploadError) {
            setPreview("")
            toast.error(uploadError.message || "Unable to update profile picture.")
        } finally {
            URL.revokeObjectURL(localPreview)
            setUploading(false)
            event.target.value = ""
        }
    }

    if (loading) return <Loading />
    if (error) return <main className="mx-auto min-h-[60vh] max-w-3xl px-6 py-16 text-red-700">{error}</main>
    if (!profile) return null

    const dashboard = profile.role === "ADMIN"
        ? { href: "/admin", label: "Admin dashboard", icon: ShieldCheck }
        : profile.role === "VENDOR"
            ? { href: "/store", label: "Seller dashboard", icon: Store }
            : { href: "/create-store", label: "Start selling on KebbiMart", icon: Store }

    return (
        <main className="mx-auto min-h-[70vh] max-w-4xl px-6 py-12 sm:py-16">
            <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#00502E]"><UserRound size={24}/></div>
                <div><p className="text-sm text-slate-500">Your account</p><h1 className="text-2xl font-semibold text-slate-900">Profile</h1></div>
            </div>
            <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-5">
                    <div className="relative">
                        <div className="h-24 w-24 overflow-hidden rounded-full border bg-slate-100 flex items-center justify-center">
                            {(preview || profile.image) ? <img src={preview || profile.image} alt="Profile picture" className="h-full w-full object-cover"/> : <UserRound size={38} className="text-slate-400"/>}
                        </div>
                        <label className="absolute -bottom-1 -right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#00502E] text-white shadow" title="Change profile picture">
                            <Camera size={17}/>
                            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploading} onChange={onImageChange}/>
                        </label>
                    </div>
                    <div>
                        <h2 className="font-semibold text-slate-900">Profile picture</h2>
                        <p className="mt-1 text-sm text-slate-500">JPEG, PNG, WebP or AVIF. Maximum 5 MB.</p>
                        {uploading && <p className="mt-2 text-sm text-[#00502E]">Uploading and saving…</p>}
                    </div>
                </div>
                <h2 className="mt-8 font-semibold text-slate-900">Personal information</h2>
                <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                    <div><dt className="text-sm text-slate-500">Full name</dt><dd className="mt-1 font-medium text-slate-900">{profile.name || "Not provided"}</dd></div>
                    <div><dt className="text-sm text-slate-500">Email address</dt><dd className="mt-1 break-all font-medium text-slate-900">{profile.email}</dd></div>
                    <div><dt className="text-sm text-slate-500">Account type</dt><dd className="mt-1 font-medium capitalize text-slate-900">{profile.role.toLowerCase()}</dd></div>
                </dl>
                <p className="mt-6 text-xs text-slate-500">Your name and email are managed by your secure sign-in account.</p>
            </section>
            <section className="mt-5 grid gap-3 sm:grid-cols-2">
                <Link href="/orders" className="flex items-center gap-3 rounded-xl border border-slate-200 p-5 font-medium text-slate-800 hover:border-emerald-700"><Package className="text-[#00502E]"/> View my orders</Link>
                <Link href={dashboard.href} className="flex items-center gap-3 rounded-xl border border-slate-200 p-5 font-medium text-slate-800 hover:border-emerald-700"><dashboard.icon className="text-[#00502E]"/> {dashboard.label}</Link>
            </section>
        </main>
    )
}
