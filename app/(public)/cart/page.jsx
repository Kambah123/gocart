'use client'
import Counter from "@/components/Counter";
import OrderSummary from "@/components/OrderSummary";
import PageTitle from "@/components/PageTitle";
import { deleteItemFromCart } from "@/lib/features/cart/cartSlice";
import { Trash2Icon } from "lucide-react";
import Image from "@/components/MarketImage";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

export default function Cart() {

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '₦';

    const { cartItems } = useSelector(state => state.cart);
    const dispatch = useDispatch();

    const [cartArray, setCartArray] = useState([]);
    const [totalPrice, setTotalPrice] = useState(0);
    const [unavailable, setUnavailable] = useState([]);
    const [error,setError] = useState(false);
    const [loading, setLoading] = useState(true);

    // Resolve the cart from the API by id so items are never limited to the
    // products that happen to be loaded on the page.
    useEffect(() => {
        const ids = Object.keys(cartItems || {});
        if (!ids.length) {
            setCartArray([]);
            setTotalPrice(0);
            setUnavailable([]);
            setLoading(false);
            return;
        }

        let active = true;
        setError(false);
        setLoading(true);
        fetch(`/api/products?ids=${encodeURIComponent(ids.join(","))}`, { cache: 'no-store' })
            .then(async response => {
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || 'Unable to load your cart.');
                if (!active) return;
                const products = data.products || [];
                const rows = ids
                    .map(id => {
                        const product = products.find(item => item.id === id);
                        return product ? { ...product, quantity: cartItems[id] } : null;
                    })
                    .filter(Boolean);
                setCartArray(rows);
                setUnavailable(ids.filter(id => !products.some(item => item.id === id)));
                setTotalPrice(rows.reduce((sum, row) => sum + row.price * row.quantity, 0));
            })
            .catch(() => { if (active) { setError(true); setCartArray([]); setTotalPrice(0); } })
            .finally(() => { if (active) setLoading(false); });

        return () => { active = false; };
    }, [cartItems]);

    const handleDeleteItemFromCart = (productId) => {
        dispatch(deleteItemFromCart({ productId }))
    }

    if (loading) return <div className="min-h-[80vh] mx-6 flex items-center justify-center text-slate-400"><h1 className="text-2xl font-semibold">Loading your cart...</h1></div>;

    if (error) return <div role="alert" className="p-12 text-center">Unable to load your cart. <button className="underline" onClick={()=>window.location.reload()}>Try again</button></div>;
    return cartArray.length > 0 || unavailable.length > 0 ? (
        <div className="min-h-screen mx-6 text-slate-800">

            <div className="max-w-7xl mx-auto ">
                {/* Title */}
                <PageTitle heading="My Cart" text="items in your cart" linkText="Add more" />

                {unavailable.length > 0 && <p role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    {unavailable.length} item{unavailable.length > 1 ? 's are' : ' is'} no longer available and will be removed from the order. <button onClick={() => unavailable.forEach(id => dispatch(deleteItemFromCart({ productId: id })))} className="font-semibold underline">Remove now</button>
                </p>}

                <div className="flex items-start justify-between gap-5 max-lg:flex-col">

                    <table className="w-full max-w-4xl text-slate-600 table-auto">
                        <thead>
                            <tr className="max-sm:text-sm">
                                <th className="text-left">Product</th>
                                <th>Quantity</th>
                                <th>Total Price</th>
                                <th className="max-md:hidden">Remove</th>
                            </tr>
                        </thead>
                        <tbody>
                            {
                                cartArray.map((item) => (
                                    <tr key={item.id} className="space-x-2">
                                        <td className="flex gap-3 my-4">
                                            <div className="flex gap-3 items-center justify-center bg-slate-100 size-18 rounded-md">
                                                <Image src={item.images[0]} className="h-14 w-auto" alt="" width={45} height={45} />
                                            </div>
                                            <div>
                                                <p className="max-sm:text-sm">{item.name}</p>
                                                <p className="text-xs text-slate-500">{item.category} · {item.stock} available</p>
                                                <p>{currency}{Number(item.price).toLocaleString('en-NG')}</p>
                                                {item.store?.username && <p className="text-xs text-slate-500">{item.store.name}</p>}
                                            </div>
                                        </td>
                                        <td className="text-center">
                                            <Counter productId={item.id} max={item.stock} />
                                        </td>
                                        <td className="text-center">{currency}{(item.price * item.quantity).toLocaleString()}</td>
                                        <td className="text-center max-md:hidden">
                                            <button onClick={() => handleDeleteItemFromCart(item.id)} className=" text-red-500 hover:bg-red-50 p-2.5 rounded-full active:scale-95 transition-all" aria-label={`Remove ${item.name}`}>
                                                <Trash2Icon size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            }
                        </tbody>
                    </table>
                    <OrderSummary totalPrice={totalPrice} items={cartArray} />
                </div>
            </div>
        </div>
    ) : (
        <div className="min-h-[80vh] mx-6 flex items-center justify-center text-slate-400">
            <h1 className="text-2xl sm:text-4xl font-semibold">Your cart is empty</h1>
        </div>
    )
}
