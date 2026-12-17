"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSaved } from "@/components/Saved";
import ProductCard from "@/components/ProductCard";

export default function SavedPage() {
    const { ids, toggle } = useSaved();
    const [snapshot, setSnapshot] = useState(null);
    useEffect(() => {
        if (!ids?.length) return;
        const controller = new AbortController();
        fetch("/api/products?ids=" + encodeURIComponent(ids.join(",")), { signal: controller.signal, cache: "no-store" })
            .then(r => { if (!r.ok) throw Error(); return r.json(); })
            .then(({products}) => setSnapshot({ ids, products }))
            .catch(() => { if (!controller.signal.aborted) setSnapshot({ ids, error: true }); });
        return () => controller.abort();
    }, [ids]);
    const pending = !ids || (ids.length && snapshot?.ids !== ids);
    return <main className="km-wrap km-page">
        <h1>Saved products</h1><p>Saved on this device</p>
        {pending ? <div role="status" className="km-skeleton" aria-label="Loading saved items"/> :
            !ids.length ? <div className="km-empty">Save products with the heart icon to find them here. <Link href="/shop">Browse products</Link></div> :
            snapshot.error ? <div className="km-empty">Couldn’t load your saved items. <button onClick={() => window.location.reload()}>Retry</button></div> :
            <div className="km-grid">{ids.map(id => {
                const product = snapshot.products.find(item => item.id === id);
                return product ? <ProductCard key={id} product={product}/> :
                    <div className="km-empty" key={id}>Item unavailable. <button onClick={() => toggle(id)}>Remove</button></div>;
            })}</div>}
    </main>;
}
