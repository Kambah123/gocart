"use client";
import { useMemo, useState, useRef } from "react";
import { useDispatch } from "react-redux";
import { clearCart } from "@/lib/features/cart/cartSlice";
import { getDeliveryFee } from "@/lib/delivery/pricing.mjs";

const initialAddress = { name:"", email:"", street:"", city:"Birnin Kebbi", state:"Kebbi", zip:"", country:"Nigeria", phone:"" };

export default function OrderSummary({ totalPrice, items = [] }) {
  const dispatch = useDispatch();
  const attempt = useRef(null);
  const shortage = items.find(item => item.quantity > item.stock || item.quantity > 50);
  const [address,setAddress] = useState(initialAddress);
  const [paymentMethod,setPaymentMethod] = useState("FLUTTERWAVE");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₦";
  // Same rule the checkout API applies, so the displayed total always matches the charge.
  const deliveryFee = useMemo(() => getDeliveryFee(address.city, address.state), [address.city, address.state]);
  const total = Number(totalPrice) + deliveryFee;
  const update = e => setAddress(current => ({...current,[e.target.name]:e.target.value}));
  async function checkout(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      if (shortage) throw new Error("Reduce the quantity before checking out.");
      if (!items.length) throw new Error("Your cart is empty.");
      const basket = JSON.stringify({items:items.map(({id,quantity})=>[id,quantity]),address,paymentMethod,total});
      if (attempt.current?.basket !== basket) attempt.current = { basket, key: crypto.randomUUID() };
      const response = await fetch("/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({checkoutKey:attempt.current.key,total:Math.round(total*100)/100,items:items.map(item=>({productId:item.id,quantity:item.quantity})),address,paymentMethod})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Checkout could not be completed.");
      if (data.paymentLink) {
        try { sessionStorage.setItem("km:checkout",JSON.stringify({reference:data.reference,items:items.map(({id,quantity})=>[id,quantity])})); } catch {}
        window.location.assign(data.paymentLink);
        return;
      }
      dispatch(clearCart());
      window.location.assign("/orders?created="+encodeURIComponent(data.orders[0]));
    } catch(err) { setError(err.message || "Checkout failed."); setBusy(false); }
  }
  return <aside className="w-full max-w-lg lg:max-w-[380px] bg-white border border-slate-200 text-slate-600 text-sm rounded-xl p-6">
    <h2 className="text-xl font-semibold text-slate-800">Checkout</h2>
    <div className="flex justify-between py-3 mt-2 border-b"><span>Subtotal</span><strong>{currency}{Number(totalPrice).toLocaleString("en-NG")}</strong></div>
    <div className="flex justify-between py-3"><span>Delivery</span><strong>{currency}{deliveryFee.toLocaleString("en-NG")}</strong></div>
    <div className="flex justify-between py-3 border-t text-base"><span className="font-semibold">Total</span><strong>{currency}{total.toLocaleString("en-NG")}</strong></div>
    <form onSubmit={checkout} className="mt-3 space-y-3">
      <p className="font-semibold text-slate-800">Delivery address</p>
      {["name","email","phone","street","city","state","zip"].map(field=><label key={field} className="block capitalize">{field}<input required name={field} type={field==="email"?"email":"text"} value={address[field]} onChange={update} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"/></label>)}
      <label className="block">Country<input required name="country" value={address.country} onChange={update} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"/></label>
      <label className="block">Payment method<select value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 p-3"><option value="FLUTTERWAVE">Pay online (Flutterwave)</option><option value="COD">Cash on delivery</option></select></label>
      {paymentMethod === "FLUTTERWAVE" && <p className="text-xs">Complete payment within 25 minutes. We hold your items for 30 minutes.</p>}
      {shortage && <p role="alert" className="text-red-700">{shortage.name} · Choose up to {Math.min(50,shortage.stock)} units.</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      <button disabled={busy || !!shortage || !items.length} className="w-full rounded-lg bg-[#00502E] py-3 font-semibold text-white disabled:opacity-50">{busy?"Processing...":paymentMethod==="COD"?"Place order":"Continue to secure payment"}</button>
    </form>
  </aside>;
}
