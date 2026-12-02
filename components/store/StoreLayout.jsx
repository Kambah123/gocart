'use client'
import { useEffect, useState } from "react"
import Loading from "../Loading"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import SellerNavbar from "./StoreNavbar"
import SellerSidebar from "./StoreSidebar"

const StoreLayout = ({ children }) => {
    const [loading, setLoading] = useState(true)
    const [storeInfo, setStoreInfo] = useState(null)
    const [error, setError] = useState("")

    useEffect(() => {
        fetch("/api/me/store", { cache: "no-store" })
            .then(async response => {
                const data = await response.json()
                if (!response.ok) throw new Error(data.error || "Unable to load seller profile.")
                setStoreInfo(data.store)
                if (!data.store) setError("You have not submitted a store application yet.")
                else if (!data.store.isActive || data.store.status !== "approved") setError("Your seller application is awaiting approval before you can access store management.")
            })
            .catch(e => setError(e.message))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <Loading />
    if (error || !storeInfo || !storeInfo.isActive) return (
        <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-800">Seller access not available yet</h1>
            <p className="text-slate-500 mt-3 max-w-lg">{error || "Your store is not active."}</p>
            <Link href="/create-store" className="bg-[#00502E] text-white mt-7 p-3 px-6 rounded-full">View seller application</Link>
        </div>
    )

    return <div className="flex flex-col min-h-screen"><SellerNavbar storeInfo={storeInfo} /><div className="flex flex-1 items-start"><SellerSidebar storeInfo={storeInfo} /><div className="flex-1 min-w-0 p-5 lg:pl-12 lg:pt-12 overflow-y-auto">{children}</div></div></div>
}
export default StoreLayout
