export const DEFAULT_COMMISSION_RATE_PERCENT = 10;

function roundMoney(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function parseCommissionRatePercent(raw) {
    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > 100) {
        return DEFAULT_COMMISSION_RATE_PERCENT;
    }
    return roundMoney(numeric);
}

export function getCommissionRatePercent(env = process.env) {
    return parseCommissionRatePercent(env.COMMISSION_RATE_PERCENT);
}

// Commission applies only to money collected for goods. Delivery fees are
// marketplace income and are never part of the vendor sale being split.
export function productRevenue(order) {
    const total = Number(order?.total) || 0;
    const deliveryFee = Number(order?.deliveryFee) || 0;
    return roundMoney(Math.max(0, total - deliveryFee));
}

export function commissionForOrder(order, ratePercent = getCommissionRatePercent()) {
    if (!order?.isPaid) return 0;
    const rate = parseCommissionRatePercent(order.commissionRate ?? ratePercent);
    return roundMoney(productRevenue(order) * rate / 100);
}

export function vendorNetForOrder(order, ratePercent = getCommissionRatePercent()) {
    if (!order?.isPaid) return 0;
    const rate = parseCommissionRatePercent(ratePercent);
    const goods = productRevenue(order);
    return roundMoney(goods - commissionForOrder(order, rate));
}

export function summarizeCommission(orders = [], ratePercent = getCommissionRatePercent()) {
    const rate = parseCommissionRatePercent(ratePercent);
    const paid = orders.filter(order => order?.isPaid);
    const unpaid = orders.filter(order => !order?.isPaid);

    const commission = paid.reduce((sum, order) => sum + commissionForOrder(order, rate), 0);
    const grossProductRevenue = paid.reduce((sum, order) => sum + productRevenue(order), 0);
    const deliveryFees = paid.reduce((sum, order) => sum + (Number(order?.deliveryFee) || 0), 0);

    return {
        commissionRatePercent: rate,
        paidOrders: paid.length,
        unpaidOrders: unpaid.length,
        grossProductRevenue: roundMoney(grossProductRevenue),
        commission: roundMoney(commission),
        vendorNet: roundMoney(grossProductRevenue - commission),
        deliveryFees: roundMoney(deliveryFees),
        unpaidValue: roundMoney(unpaid.reduce((sum, order) => sum + (Number(order?.total) || 0), 0)),
    };
}
