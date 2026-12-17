"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { categories } from "@/components/MarketCategories";

function Shop() {
    const params = useSearchParams();
    const router = useRouter();
    const search = params.get("search") || "";
    const category = params.get("category") || "";
    const sort = params.get("sort") || "featured";
    const [result, setResult] = useState(null);
    const [stores, setStores] = useState([]);
    const page = Math.max(1, Math.min(1000, parseInt(params.get("page"), 10) || 1));
    const query = new URLSearchParams({ search, category, sort, page: String(page), limit: "30" }).toString();
    function change(key, value) {
        const next = new URLSearchParams(params.toString());
        next.delete("page");
        if (value) next.set(key, value); else next.delete(key);
        router.push("/shop?" + next.toString(), { scroll: key === "page" });
    }
    useEffect(() => {
        const controller = new AbortController();
        fetch("/api/products?" + query, { cache: "no-store", signal: controller.signal })
            .then(r => { if (!r.ok) throw Error(); return r.json(); })
            .then(data => setResult({ ...data, query }))
            .catch(() => { if (!controller.signal.aborted) setResult({ query, error: true }); });
        return () => controller.abort();
    }, [query]);
    useEffect(() => {
        fetch("/api/stores?featured=1").then(r => r.json()).then(data => setStores(data.stores || [])).catch(() => {});
    }, []);
    return <main className="km-wrap km-page">
        <div className="km-heading">
            <h1>{search ? "Results for “" + search + "”" : category || "All products"}</h1>
            <select aria-label="Sort products" value={sort} onChange={e => change("sort",e.target.value)}>
                <option value="featured">Featured first</option><option value="new">Newest first</option>
                <option value="low">Price: low to high</option><option value="high">Price: high to low</option>
            </select>
        </div>
        <div className="km-filters">
            <button aria-pressed={!category} onClick={() => change("category","")}>All</button>
            {categories.map(c => <button key={c.name} aria-pressed={c.name === category} onClick={() => change("category",c.name)}>{c.label}</button>)}
        </div>
        {stores.length > 0 && <div className="km-filters">Featured shops {stores.map(s => <Link key={s.id} href={"/shop/" + s.username}>{s.name}</Link>)}</div>}
        {result?.query !== query ? <div className="km-skeleton" role="status" aria-label="Loading products"/> :
            result.error ? <div className="km-empty" role="alert">Products couldn’t load. <button onClick={() => window.location.reload()}>Retry</button></div> :
            !result.products.length ? <div className="km-empty">{category || search || page > 1 ?
                <>No products found here. <Link href="/shop">Clear filters</Link></> :
                <>Local shops haven’t listed any products yet. <Link href="/create-store">Open a store</Link></>}</div> :
            <><div className="km-grid">{result.products.map(p => <ProductCard key={p.id} product={p}/>)}</div>
                {(page > 1 || result.hasMore) && <div className="km-filters">
                    {page > 1 && <button onClick={() => change("page",page-1)}>Previous</button>}
                    Page {page}
                    {result.hasMore && <button onClick={() => change("page",page+1)}>Next</button>}
                </div>}</>}
    </main>;
}
export default function ShopPage() {
    return <Suspense fallback={<div className="km-skeleton"/>}><Shop/></Suspense>;
}
