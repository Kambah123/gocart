import Link from "next/link";
import { MapPin, Store } from "lucide-react";
import BrandLogo from "./BrandLogo";

const Footer = () => (
    <footer className="mx-6 bg-white">
        <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row items-start justify-between gap-10 py-10 border-b border-slate-200 text-slate-500">
                <div className="max-w-md">
                    <BrandLogo />
                    <p className="mt-5 text-sm leading-7">A local marketplace connecting shoppers with independent sellers, neighbourhood shops and growing businesses across Kebbi State. Discover more, shop local and help our business community grow.</p>
                    <p className="flex items-center gap-2 mt-4 text-sm"><MapPin size={16} /> Kebbi State, Nigeria</p>
                </div>
                <div className="flex flex-wrap gap-12 text-sm">
                    <div>
                        <h3 className="font-semibold text-slate-800 mb-4">Explore</h3>
                        <ul className="space-y-3">
                            <li><Link href="/shop" className="hover:text-[#00502E]">All products</Link></li>
                            <li><Link href="/cart" className="hover:text-[#00502E]">Shopping cart</Link></li>
                            <li><Link href="/orders" className="hover:text-[#00502E]">My orders</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-800 mb-4">For sellers</h3>
                        <ul className="space-y-3">
                            <li><Link href="/create-store" className="inline-flex items-center gap-2 hover:text-[#00502E]"><Store size={15} /> Open a store</Link></li>
                            <li><Link href="/sign-in" className="hover:text-[#00502E]">Seller sign in</Link></li>
                        </ul>
                    </div>
                </div>
            </div>
            <p className="py-4 text-xs text-slate-500">© {new Date().getFullYear()} KebbiMart. Built to connect local businesses and shoppers.</p>
        </div>
    </footer>
);

export default Footer;
