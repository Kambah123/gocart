'use client'

import { addToCart } from "@/lib/features/cart/cartSlice";
import { StarIcon, StoreIcon, TagIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Image from "@/components/MarketImage";
import Counter from "./Counter";
import { useDispatch, useSelector } from "react-redux";

const ProductDetails = ({ product }) => {
    const productId = product.id;
    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '₦';
    const cart = useSelector(state => state.cart.cartItems);
    const dispatch = useDispatch();
    const router = useRouter();
    const [mainImage, setMainImage] = useState(product.images[0]);
    const addToCartHandler = () => dispatch(addToCart({ productId }));
    const reviewCount = product.rating?.length || 0;
    const averageRating = reviewCount
        ? product.rating.reduce((acc, item) => acc + item.rating, 0) / reviewCount
        : 0;
    const discount = product.mrp > 0
        ? Math.max(0, ((product.mrp - product.price) / product.mrp * 100))
        : 0;

    return (
        <div className="flex max-lg:flex-col gap-12">
            <div className="flex max-sm:flex-col-reverse gap-3">
                <div className="flex sm:flex-col gap-3">
                    {product.images.map((image, index) => (
                        <button type="button" key={index} onClick={() => setMainImage(image)} aria-label={`View product image ${index + 1}`} className="bg-slate-100 flex items-center justify-center size-26 rounded-lg group cursor-pointer">
                            <Image src={image} className="group-hover:scale-103 group-active:scale-95 transition" alt={product.name} width={45} height={45} />
                        </button>
                    ))}
                </div>
                <div className="flex justify-center items-center h-100 sm:size-113 bg-slate-100 rounded-lg">
                    <Image src={mainImage} alt={product.name} width={500} height={500} />
                </div>
            </div>
            <div className="flex-1">
                <h1 className="text-3xl font-semibold text-slate-800">{product.name}</h1>
                <div className="flex items-center mt-2">
                    {Array(5).fill('').map((_, index) => <StarIcon key={index} size={14} className="text-transparent mt-0.5" fill={averageRating >= index + 1 ? "#00C950" : "#D1D5DB"} />)}
                    <p className="text-sm ml-3 text-slate-500">{reviewCount} Reviews</p>
                </div>
                <div className="flex items-start my-6 gap-3 text-2xl font-semibold text-slate-800">
                    <p>{currency}{Number(product.price).toLocaleString('en-NG')}</p>
                    {product.mrp > product.price && <p className="text-xl text-slate-500 line-through">{currency}{Number(product.mrp).toLocaleString('en-NG')}</p>}
                </div>
                {discount > 0 && <div className="flex items-center gap-2 text-slate-500"><TagIcon size={14} /><p>Save {discount.toFixed(0)}% compared with the listed price</p></div>}
                <p className="mt-5 text-sm font-medium text-emerald-800">{product.stock > 0 && product.inStock ? product.stock + " available" : "Sold out"}</p>
                <div className="flex items-end gap-5 mt-4">
                    {cart[productId] && <div className="flex flex-col gap-3"><p className="text-lg text-slate-800 font-semibold">Quantity</p><Counter productId={productId} max={product.stock} /></div>}
                    <button disabled={!product.inStock || !product.stock} onClick={() => !cart[productId] ? addToCartHandler() : router.push('/cart')} className="bg-slate-800 text-white px-10 py-3 text-sm font-medium rounded hover:bg-slate-900 active:scale-95 transition">
                        {!cart[productId] ? 'Add to Cart' : 'View Cart'}
                    </button>
                </div>
                <hr className="border-gray-300 my-5" />
                {product.store?.username
                    ? <Link href={`/shop/${product.store.username}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-700 transition hover:border-emerald-700">
                        <StoreIcon size={16} className="text-[#00502E]" />
                        <span>Sold by <strong>{product.store.name || `@${product.store.username}`}</strong></span>
                    </Link>
                    : null}
                <p className="mt-4 text-sm text-slate-500">Check the seller&apos;s product details and available fulfilment arrangements before placing an order.</p>
            </div>
        </div>
    )
}

export default ProductDetails
