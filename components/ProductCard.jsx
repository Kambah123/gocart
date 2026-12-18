"use client";
import { Plus, Star, Check } from "lucide-react";
import Image from "@/components/MarketImage";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import { addToCart } from "@/lib/features/cart/cartSlice";
import { SaveButton } from "./Saved";

export default function ProductCard({ product }) {
    const { id, name, images, price, mrp, rating, store } = product;
    const count = useSelector(state => state.cart.cartItems[id] || 0);
    const dispatch = useDispatch();
    const discount = mrp > price ? Math.round(100 * (1 - price / mrp)) : 0;
    const format = n => "₦" + Number(n).toLocaleString("en-NG");
    const avg = rating?.length ? rating.reduce((sum, item) => sum + item.rating, 0) / rating.length : null;
    function add() {
        if (count >= 50) return toast.error("Maximum of 50 per item");
        dispatch(addToCart({ productId: id }));
        toast.success("Added to cart", { id: "km-add", duration: 1500 });
    }
    return <article className="km-card">
        <div className="km-picture">
            <Link href={"/product/" + id} aria-label={name}>
                {images?.[0] ? <Image src={images[0]} alt={name} width={480} height={480}/> : <span>Image unavailable</span>}
            </Link>
            {(discount > 0 || product.isFeatured) && <span className="km-tag">{discount ? "−" + discount + "%" : "Featured"}</span>}
            <SaveButton product={product}/>
        </div>
        <div className="km-card-info">
            {store?.username && <Link className="km-seller" href={"/shop/" + store.username}>{store.name || store.username}</Link>}
            <Link className="km-name" href={"/product/" + id}>{name}</Link>
            {avg !== null && <small><Star size={13} fill="#e9a315" color="#e9a315"/> {avg.toFixed(1)} ({rating.length})</small>}
            <div className="km-price"><div>{format(price)}{discount > 0 && <s>{format(mrp)}</s>}</div>
                {product.inStock === false ? <small>Sold out</small> :
                    <button type="button" onClick={add} aria-label={"Add " + name + " to cart"}>
                        {count ? <Check size={18}/> : <Plus size={20}/>}
                    </button>}
            </div>
        </div>
    </article>;
}
