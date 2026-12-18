'use client'
import { Search, ShoppingCart, Store, UserRound, LogOut, Package, Heart, MapPin, Home, LayoutGrid, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { browserClient } from "@/lib/auth/client";
import BrandLogo from "./BrandLogo";

import { useSaved } from "./Saved";
import { categories } from "./MarketCategories";

const Navbar = () => {
    const path = usePathname();
    const { ids } = useSaved();
    const router = useRouter();
    const [search, setSearch] = useState('');
    const [role,setRole]=useState(null);
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [signingOut, setSigningOut] = useState(false);
    const cartCount = useSelector(state => state.cart.total);

    useEffect(()=>{
        let active=true;
        setRole(null);
        if(user?.id) fetch("/api/me/role",{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active)setRole(d.role)}).catch(()=>{});
        return ()=>{active=false};
    },[user?.id,path]);
    const refreshSession = useCallback(async () => {
        try {
            const result = await browserClient().auth.getUser();
            setUser(result?.data?.user || null);
        } catch (error) {
            console.error("Unable to read KebbiMart session:", error);
            setUser(null);
        } finally {
            setAuthLoading(false);
        }
    }, []);

    useEffect(() => {
        const { data: { subscription } } = browserClient().auth.onAuthStateChange((_event, session) => {
            setUser(session?.user || null);
            setAuthLoading(false);
        });
        const onAuthChanged = () => refreshSession();
        const onFocus = () => refreshSession();
        window.addEventListener("kebbimart:auth-changed", onAuthChanged);
        window.addEventListener("focus", onFocus);
        return () => {
            subscription.unsubscribe();
            window.removeEventListener("kebbimart:auth-changed", onAuthChanged);
            window.removeEventListener("focus", onFocus);
        };
    }, [refreshSession]);

    const handleSearch = (e) => {
        e.preventDefault();
        router.push(`/shop?search=${encodeURIComponent(search.trim())}`);
    };

    const handleSignOut = async () => {
        setSigningOut(true);
        try {
            const result = await browserClient().auth.signOut({ scope: "local" });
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


    const profile = user ? "/profile" : "/sign-in";
    const cart = <span className="km-count"><ShoppingCart size={22}/><b>{cartCount}</b></span>;
    return <>
        <div className="km-strip"><div className="km-wrap">
            <span><MapPin size={14}/> Kebbi State, Nigeria</span>
            <Link href="/create-store"><Store size={14}/> Sell on KebbiMart</Link>
            <Link href="/orders"><Package size={14}/> My orders</Link>
        </div></div>
        <header className="km-header">
            <div className="km-wrap km-tools">
                <BrandLogo className="km-logo"/>
                <form role="search" className="km-search" onSubmit={handleSearch}>
                    <Search size={20}/>
                    <input type="search" placeholder="Search products and local shops" aria-label="Search products and local shops" maxLength={100} value={search} onChange={e => setSearch(e.target.value)}/>
                    <button>Search</button>
                </form>
                <div className="km-actions">
                    {user ? <details onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}
                        onKeyDown={e => { if (e.key === "Escape") e.currentTarget.open = false; }}>
                        <summary aria-label="Account"><UserRound/><span>Account</span><ChevronDown size={15}/></summary>
                        <div onClick={e => { e.currentTarget.parentElement.open = false; }}>
                            <Link href="/profile">Profile</Link>
                            {role==="ADMIN" && <Link href="/admin">Admin dashboard</Link>}
                            {role==="VENDOR" && <Link href="/store">Seller dashboard</Link>}
                            <Link href="/activity">Notifications</Link><Link href="/orders">My orders</Link>
                            <button disabled={signingOut} onClick={handleSignOut}><LogOut size={16}/> Sign out</button>
                        </div>
                    </details> : <Link href={profile} aria-label="Sign in"><UserRound/><span>{authLoading ? "Account" : "Sign in"}</span></Link>}
                    <Link href="/saved" aria-label="Saved products"><Heart size={22}/><span>Saved{ids?.length ? " (" + ids.length + ")" : ""}</span></Link>
                    <Link href="/cart" aria-label={"Cart, " + cartCount + " items"}>{cart}<span>Cart</span></Link>
                </div>
            </div>
        </header>
        <nav className="km-links km-wrap" aria-label="Departments">
            <Link href="/shop"><LayoutGrid size={17}/> All products</Link>
            {categories.slice(0,6).map(c => <Link key={c.name} href={c.href}>{c.label}</Link>)}
            <Link href="/shop?sort=new">New arrivals</Link>
        </nav>
        <nav className="km-tabs" aria-label="Mobile navigation">
            {[[Home,"Home","/"],[LayoutGrid,"Shop","/shop"],[Heart,"Saved","/saved"],[ShoppingCart,"Cart","/cart"],[UserRound,"Account",profile]].map(([Icon,label,href]) =>
                <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
                    {label === "Cart" ? cart : <Icon size={21}/>} {label}
                </Link>)}
        </nav>
    </>;
};
export default Navbar;
