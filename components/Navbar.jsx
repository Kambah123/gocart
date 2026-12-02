'use client'
import { Search, ShoppingCart, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSelector } from "react-redux";

const Navbar = () => {
    const router = useRouter();
    const [search, setSearch] = useState('');
    const cartCount = useSelector(state => state.cart.total);

    const handleSearch = (e) => {
        e.preventDefault();
        router.push(`/shop?search=${encodeURIComponent(search)}`);
    };

    return (
        <nav className="relative bg-white">
            <div className="mx-6">
                <div className="flex items-center justify-between max-w-7xl mx-auto py-4 transition-all">
                    <Link href="/" className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-800">
                        Kebbi<span className="text-green-600">Market</span>
                        <span className="text-green-600">.</span>
                    </Link>

                    <div className="hidden sm:flex items-center gap-4 lg:gap-7 text-slate-600">
                        <Link href="/">Home</Link>
                        <Link href="/shop">Explore products</Link>
                        <Link href="/create-store" className="flex items-center gap-2"><Store size={17} /> Sell with us</Link>
                        <form onSubmit={handleSearch} className="hidden xl:flex items-center w-64 text-sm gap-2 bg-slate-100 px-4 py-3 rounded-full">
                            <Search size={18} className="text-slate-600" />
                            <input className="w-full bg-transparent outline-none placeholder-slate-500" type="text" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} required />
                        </form>
                        <Link href="/cart" className="relative flex items-center gap-2 text-slate-600">
                            <ShoppingCart size={18} /> Cart
                            <span className="absolute -top-2 left-3 text-[9px] text-white bg-slate-700 min-w-4 h-4 px-1 rounded-full flex items-center justify-center">{cartCount}</span>
                        </Link>
                        <Link href="/sign-in" className="px-6 py-2 bg-green-600 hover:bg-green-700 transition text-white rounded-full">Sign in</Link>
                    </div>

                    <div className="sm:hidden flex items-center gap-3">
                        <Link href="/cart" aria-label="Shopping cart" className="relative text-slate-700"><ShoppingCart size={21} /><span className="absolute -top-2 -right-2 text-[9px] text-white bg-slate-700 min-w-4 h-4 px-1 rounded-full flex items-center justify-center">{cartCount}</span></Link>
                        <Link href="/sign-in" className="px-4 py-2 bg-green-600 text-sm text-white rounded-full">Sign in</Link>
                    </div>
                </div>
            </div>
            <hr className="border-gray-200" />
        </nav>
    )
}

export default Navbar
