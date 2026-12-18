'use client'

import { usePathname } from "next/navigation"
import { CircleDollarSignIcon, Wallet, Bell, HomeIcon, PackageIcon, ShieldCheckIcon, ShoppingBagIcon, StoreIcon, TicketPercentIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import BrandLogo from "@/components/BrandLogo"

const AdminSidebar = () => {

    const pathname = usePathname()

    const sidebarLinks = [
        {name:'Requests',href:'/admin/requests',icon:Wallet},
        {name:'Updates',href:'/activity',icon:Bell},
        { name: 'Dashboard', href: '/admin', icon: HomeIcon },
        { name: 'Orders', href: '/admin/orders', icon: ShoppingBagIcon },
        { name: 'Commissions', href: '/admin/commissions', icon: CircleDollarSignIcon },
        { name: 'Products', href: '/admin/products', icon: PackageIcon },
        { name: 'Stores', href: '/admin/stores', icon: StoreIcon },
        { name: 'Approve Store', href: '/admin/approve', icon: ShieldCheckIcon },
        { name: 'Coupons', href: '/admin/coupons', icon: TicketPercentIcon  },
    ]

    return (
        <div className="inline-flex h-full flex-col gap-5 border-r border-slate-200 sm:min-w-60">
            <div className="flex flex-col gap-3 justify-center items-center pt-8 max-sm:hidden">
                <BrandLogo className="scale-90" />
                <p className="text-slate-700">Marketplace admin</p>
            </div>

            <div className="max-sm:mt-6">
                {
                    sidebarLinks.map((link, index) => (
                        <Link aria-label={link.name} key={index} href={link.href} className={`relative flex items-center gap-3 text-slate-500 hover:bg-slate-50 p-2.5 transition ${pathname === link.href && 'bg-slate-100 sm:text-slate-600'}`}>
                            <link.icon size={18} className="sm:ml-5" />
                            <p className="max-sm:hidden">{link.name}</p>
                            {pathname === link.href && <span className="absolute bg-green-500 right-0 top-1.5 bottom-1.5 w-1 sm:w-1.5 rounded-l"></span>}
                        </Link>
                    ))
                }
            </div>
        </div>
    )
}

export default AdminSidebar