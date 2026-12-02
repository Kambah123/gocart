'use client'
import Link from "next/link"
import BrandLogo from "@/components/BrandLogo"

const StoreNavbar = ({ storeInfo }) => (
    <div className="flex items-center justify-between gap-4 px-5 sm:px-10 py-3 border-b border-slate-200 bg-white">
        <BrandLogo />
        <div className="text-right">
            <p className="text-xs text-slate-500">Seller workspace</p>
            <p className="text-sm font-semibold text-slate-800">{storeInfo?.name || "Your store"}</p>
        </div>
        <Link href="/" className="text-sm text-[#00502E]">View marketplace</Link>
    </div>
)
export default StoreNavbar
