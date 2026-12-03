'use client'

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import Loading from "@/components/Loading"
import { UserRound, Package, Store, ShieldCheck } from "lucide-react"

export default function ProfilePage() {
    const router = useRouter()
    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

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
                <h2 className="font-semibold text-slate-900">Personal information</h2>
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
