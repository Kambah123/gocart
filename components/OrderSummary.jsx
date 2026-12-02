const OrderSummary = ({ totalPrice }) => {
    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '₦';

    return (
        <aside className="w-full max-w-lg lg:max-w-[340px] bg-slate-50 border border-slate-200 text-slate-600 text-sm rounded-xl p-7">
            <h2 className="text-xl font-semibold text-slate-800">Cart summary</h2>
            <div className="flex justify-between py-5 mt-3 border-b border-slate-200">
                <span>Subtotal</span>
                <span className="font-medium text-slate-800">{currency}{Number(totalPrice).toLocaleString('en-NG')}</span>
            </div>
            <div className="flex justify-between py-4">
                <span>Delivery</span>
                <span>To be confirmed</span>
            </div>
            <div className="flex justify-between py-4 border-t border-slate-200 text-base">
                <span className="font-medium text-slate-800">Estimated total</span>
                <span className="font-semibold text-slate-900">{currency}{Number(totalPrice).toLocaleString('en-NG')}</span>
            </div>
            <div className="mt-4 rounded-lg bg-amber-50 border border-amber-200 p-4 text-xs leading-5 text-amber-900">
                Checkout is not available in this marketplace preview yet. Live orders, payment processing and delivery arrangements will be enabled after they are implemented and tested.
            </div>
            <button type="button" disabled className="w-full mt-5 bg-slate-300 text-slate-600 py-3 rounded cursor-not-allowed">
                Checkout coming soon
            </button>
        </aside>
    );
};

export default OrderSummary
