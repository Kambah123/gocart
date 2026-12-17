"use client";
import Link from "next/link";
import { useSelector } from "react-redux";
import { ArrowRight, Store } from "lucide-react";
import MarketHero from "@/components/MarketHero";
import MarketCategories from "@/components/MarketCategories";
import ProductCard from "@/components/ProductCard";

export default function Home() {
    const { list, status } = useSelector(state => state.product);
    return <main className="km-wrap km-home">
        <MarketHero/>
        <MarketCategories/>
        {list.length > 0 ? <section className="km-section">
            <div className="km-heading"><h2>From local shops</h2><Link href="/shop">Shop all <ArrowRight size={16}/></Link></div>
            <div className="km-grid">{list.slice(0, 10).map(p => <ProductCard key={p.id} product={p}/>)}</div>
        </section> : status === "error" ? <div className="km-empty" role="alert">Products couldn’t load. <button onClick={() => window.location.reload()}>Try again</button></div> :
            status !== "ready" && <div className="km-skeleton" role="status" aria-label="Loading products"/>}
        <section className="km-open">
            <Store size={38}/>
            <div><h2>Have a shop in Kebbi?</h2><p>Bring your products online and reach customers across the state.</p></div>
            <Link className="km-primary" href="/create-store">Start selling <ArrowRight size={18}/></Link>
        </section>
    </main>;
}
