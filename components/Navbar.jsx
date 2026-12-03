'use client'
import { Search, ShoppingCart, Store, UserRound, LogOut, Package } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { authClient } from "@/lib/auth/client";
import BrandLogo from "./BrandLogo";

const Navbar = () => {
    const router = useRouter();
    const [search, setSearch] = useState('');
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [signingOut, setSigningOut] = useState(false);
    const cartCount = useSelector(state => state.cart.total);

    const refreshSession = useCallback(async () => {
        try {
            const result = await authClient.getSession();
            setUser(result?.data?.user || null);
        } catch (error) {
            console.error("Unable to read KebbiMart session:", error);
            setUser(null);
        } finally {
            setAuthLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshSession();
        const onAuthChanged = () => refreshSession();
        const onFocus = () => refreshSession();
        window.addEventListener("kebbimart:auth-changed", onAuthChanged);
        window.addEventListener("focus", onFocus);
        return () => {
            window.removeEventListener("kebbimart:auth-changed", onAuthChanged);
            window.removeEventListener("focus", onFocus);
        };
    }, [refreshSession]);

    const handleSearch = (e) => {
        e.preventDefault();
        router.push(`/shop?search=${encodeURIComponent(search)}`);
    };

    const handleSignOut = async () => {
        setSigningOut(true);
        try {
            const result = await authClient.signOut();
            if (result?.error) throw new Error(result.error.message || "Unable to sign out.");
            setUser(null);
            window.dispatchEvent(new Event("kebbimart:auth-changed"));
            router.push("/");
            router.refresh();
        } catch (error) {
            console.error("KebbiMart sign out failed:", error);
        } finally {
            setSigningOut(false);
        }
    };

    const accountLinks = user ? (
        <div className="flex items-center gap-3 text-sm">
            <Link href="/profile" className="flex items-center gap-1.5 text-slate-600 hover:text-[#00502E]"><UserRound size={17}/> Profile</Link><Link href="/orders" className="flex items-center gap-1.5 text-slate-600 hover:text-[#00502E]"><Package size={17}/> My orders</Link>
            <span className="hidden lg:inline max-w-36 truncate text-slate-600">{user.name || user.email}</span>
            <button onClick={handleSignOut} disabled={signingOut} className="px-4 py-2 border border-slate-200 hover:border-red-200 hover:text-red-600 rounded-full disabled:opacity-60">
                {signingOut ? "Signing out..." : "Sign out"}
            </button>
        </div>
    ) : authLoading ? (
        <span className="inline-block h-9 w-20 rounded-full bg-slate-100 animate-pulse" aria-label="Checking account"/>
    ) : (
        <Link href="/sign-in" className="px-6 py-2 bg-[#00502E] hover:bg-[#003d23] transition text-white rounded-full">Sign in</Link>
    );

    return (
        <nav className="relative bg-white">
            <div className="mx-6">
                <div className="flex items-center justify-between max-w-7xl mx-auto py-4 transition-all">
                    <BrandLogo />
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
                            <span className="absolute -top-2 left-3 text-[9px] text-white bg-[#00502E] min-w-4 h-4 px-1 rounded-full flex items-center justify-center">{cartCount}</span>
                        </Link>
                        {accountLinks}
                    </div>
                    <div className="sm:hidden flex items-center gap-3">
                        <Link href="/cart" aria-label="Shopping cart" className="relative text-slate-700"><ShoppingCart size={21}/><span className="absolute -top-2 -right-2 text-[9px] text-white bg-[#00502E] min-w-4 h-4 px-1 rounded-full flex items-center justify-center">{cartCount}</span></Link>
                        {user ? <><Link href="/profile" aria-label="Your profile" className="text-slate-700"><UserRound size={20}/></Link><button onClick={handleSignOut} disabled={signingOut} className="px-3 py-2 border border-slate-200 text-sm rounded-full">{signingOut ? "..." : "Sign out"}</button></> : authLoading ? <span className="h-8 w-16 rounded-full bg-slate-100 animate-pulse"/> : <Link href="/sign-in" className="px-4 py-2 bg-[#00502E] text-sm text-white rounded-full">Sign in</Link>}
                    </div>
                </div>
            </div>
            <hr className="border-gray-200"/>
        </nav>
    );
};

export default Navbar;
