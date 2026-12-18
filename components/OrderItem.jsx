'use client'
import Image from "@/components/MarketImage";
import Rating from "./Rating";
import { useState } from "react";
import RatingModal from "./RatingModal";
import { ORDER_STATUSES, statusLabel, statusProgress } from "@/lib/orders/status";

const OrderStatus = ({ order }) => {
    if (order.reviewTransaction) return <p className="text-sm text-amber-800">Payment under review. Please do not pay again.</p>;
    if (order.releasedAt) return <p className="text-sm text-slate-600">Payment window closed. Stock released.</p>;
    const progress = statusProgress(order.status);
    return (
        <div className="text-sm">
            <p className="font-medium text-slate-700">{statusLabel(order.status)}</p>{order.deliveryNote && <p className="break-words text-emerald-900">{order.deliveryNote}</p>}
            <div className="mt-2 flex gap-1" aria-label={`Fulfilment step ${progress + 1} of ${ORDER_STATUSES.length}`}>
                {ORDER_STATUSES.map((step, index) => (
                    <span key={step} className={`h-1.5 w-6 rounded-full ${index <= progress ? 'bg-[#00502E]' : 'bg-slate-200'}`} />
                ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">{order.isPaid ? 'Paid' : order.paymentMethod === 'COD' ? 'Pay on delivery' : 'Awaiting payment'}</p>
        </div>
    );
};

const OrderItem = ({ order }) => {

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '₦';
    const [ratingModal, setRatingModal] = useState(null);

    const [ratings,setRatings] = useState(order.ratings || []);

    return (
        <>
            <tr className="text-sm">
                <td className="text-left">
                    <div className="flex flex-col gap-6">
                        {order.orderItems.map((item, index) => (
                            <div key={index} className="flex items-center gap-4">
                                <div className="w-20 aspect-square bg-slate-100 flex items-center justify-center rounded-md">
                                    <Image
                                        className="h-14 w-auto"
                                        src={item.product.images[0]}
                                        alt="product_img"
                                        width={50}
                                        height={50}
                                    />
                                </div>
                                <div className="flex flex-col justify-center text-sm">
                                    <p className="font-medium text-slate-600 text-base">{item.productName || item.product.name}</p>
                                    <p>{currency}{item.price.toLocaleString("en-NG")} × {item.quantity}</p>
                                    <p className="mb-1">{new Date(order.createdAt).toDateString()}</p>
                                    <div>
                                        {ratings.find(rating => order.id === rating.orderId && item.product.id === rating.productId)
                                            ? <Rating value={ratings.find(rating => order.id === rating.orderId && item.product.id === rating.productId).rating} />
                                            : <button onClick={() => setRatingModal({ orderId: order.id, productId: item.product.id })} className={`text-green-500 hover:bg-green-50 transition ${order.status !== "DELIVERED" && 'hidden'}`}>Rate Product</button>
                                        }</div>
                                    {ratingModal?.productId===item.product.id && <RatingModal onSaved={rating=>setRatings(list=>[...list,rating])} ratingModal={ratingModal} setRatingModal={setRatingModal} />}
                                </div>
                            </div>
                        ))}
                    </div>
                </td>

                <td className="text-center max-md:hidden">
                    {order.isCouponUsed && <p className="text-emerald-800">{order.coupon.code} · {order.coupon.discount}% off goods</p>}
                    <p>{currency}{Number(order.total).toLocaleString('en-NG')}</p>
                    {Number(order.deliveryFee) > 0 && <p className="mt-1 text-xs text-slate-500">incl. {currency}{Number(order.deliveryFee).toLocaleString('en-NG')} delivery</p>}
                </td>

                <td className="text-left max-md:hidden">
                    <p>{order.address.name}, {order.address.street},</p>
                    <p>{order.address.city}, {order.address.state}, {order.address.zip}, {order.address.country},</p>
                    <p>{order.address.phone}</p>
                </td>

                <td className="text-left space-y-2 text-sm max-md:hidden">
                    <OrderStatus order={order} />
                </td>
            </tr>
            {/* Mobile */}
            <tr className="md:hidden">
                <td colSpan={5}>
                    <p>{order.address.name}, {order.address.street}</p>
                    <p>{order.address.city}, {order.address.state}, {order.address.zip}, {order.address.country}</p>
                    <p>{order.address.phone}</p>
                    <br />
                    <div className="flex items-center">
                        <div className='mx-auto rounded bg-slate-50 px-6 py-2'>
                            <OrderStatus order={order} />
                        </div>
                    </div>
                </td>
            </tr>
            <tr>
                <td colSpan={4}>
                    <div className="border-b border-slate-300 w-6/7 mx-auto" />
                </td>
            </tr>
        </>
    )
}

export default OrderItem
