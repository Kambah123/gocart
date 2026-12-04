'use client'
import ProductDescription from "@/components/ProductDescription";
import ProductDetails from "@/components/ProductDetails";
import Loading from "@/components/Loading";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

export default function Product() {

    const { productId } = useParams();
    const [product, setProduct] = useState();
    const [status, setStatus] = useState("loading");
    const products = useSelector(state => state.product.list);

    useEffect(() => {
        let active = true;
        scrollTo(0, 0);

        // Use the already-loaded catalogue when possible, otherwise ask the API
        // for this exact product so any listing is reachable by direct link.
        const cached = products.find(item => item.id === productId);
        if (cached) {
            setProduct(cached);
            setStatus("ready");
            return () => { active = false; };
        }

        setStatus("loading");
        fetch(`/api/products?ids=${encodeURIComponent(productId)}`, { cache: "no-store" })
            .then(async response => {
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || "Unable to load this product.");
                const found = (data.products || [])[0];
                if (!active) return;
                if (found) { setProduct(found); setStatus("ready"); }
                else setStatus("missing");
            })
            .catch(() => { if (active) setStatus("error"); });

        return () => { active = false; };
    }, [productId, products]);

    if (status === "loading") return <Loading />;

    if (status !== "ready" || !product) {
        return <div className="mx-6">
            <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center text-center">
                <h1 className="text-2xl font-semibold text-slate-700">
                    {status === "missing" ? "This product is no longer available" : "We could not load this product"}
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                    {status === "missing" ? "It may have been removed or hidden by the seller." : "Please try again in a moment."}
                </p>
                <Link href="/shop" className="mt-6 rounded-full bg-[#00502E] px-6 py-3 text-sm text-white">Browse the marketplace</Link>
            </div>
        </div>;
    }

    return (
        <div className="mx-6">
            <div className="max-w-7xl mx-auto">

                {/* Breadcrums */}
                <div className="text-gray-600 text-sm mt-8 mb-5">
                    <Link href="/shop" className="hover:underline">Home</Link> / <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:underline">{product.category}</Link>
                </div>

                {/* Product Details */}
                <ProductDetails product={product} />

                {/* Description & Reviews */}
                <ProductDescription product={product} />
            </div>
        </div>
    );
}
