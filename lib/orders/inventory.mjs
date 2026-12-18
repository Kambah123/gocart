export const validStock = n => Number.isSafeInteger(n) && n >= 0 && n <= 1000000;
export const HOLD_MINUTES = 30;
export class CheckoutConflict extends Error {}

// Keep every inventory mutation inside the same transaction as the orders.
// A consistent product lock order avoids two baskets deadlocking each other.
export async function reserve(tx, products, quantities) {
    for (const product of [...products].sort((a,b) => a.id.localeCompare(b.id))) {
        const quantity = quantities.get(product.id);
        const result = await tx.product.updateMany({
            where: {
                id: product.id, storeId: product.storeId, adminHidden:false, inStock:true,
                price: product.price, stock: { gte: quantity },
                store: { isActive: true, status: "approved" },
            },
            data: { stock: { decrement: quantity } },
        });
        if (result.count !== 1) throw new CheckoutConflict("A price or stock level changed. Refresh your cart.");
    }
}

// Claim all seller orders for a checkout together. Payment verification
// uses the opposite conditional update, so only one path can win.
export async function releaseExpired(db, now = new Date()) {
    const expired = { isPaid: false, releasedAt: null, reservedUntil: { lte: now }, paymentMethod: "FLUTTERWAVE" };
    const candidates = await db.order.findMany({
        where: expired, select: { paymentReference: true }, take: 20, orderBy: { reservedUntil: "asc" },
    });
    for (const paymentReference of new Set(candidates.map(o => o.paymentReference).filter(Boolean))) {
        await db.$transaction(async tx => {
            const claimed = await tx.order.updateManyAndReturn({
                where: { ...expired, paymentReference },
                data: { releasedAt: now, reservedUntil: null }, select: { id: true },
            });
            if (!claimed.length) return;
            const items = await tx.orderItem.findMany({
                where: { orderId: { in: claimed.map(o => o.id) } },
                orderBy: { productId: "asc" },
            });
            for (const item of items) {
                await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
            }
        }, { timeout: 15000 });
    }
}
