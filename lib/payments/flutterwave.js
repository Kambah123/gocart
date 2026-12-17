import { prisma } from "@/lib/db/prisma";

export async function verifyFlutterwaveTransaction(transactionId, expectedReference) {
    const secret = process.env.FLW_SECRET_KEY;
    if (!secret || !/^\d+$/.test(transactionId) || !/^KM-[a-f0-9-]{36}$/i.test(expectedReference)) {
        return { ok: false, reason: "missing_details" };
    }
    const where = { paymentReference: expectedReference, paymentMethod: "FLUTTERWAVE" };
    const orders = await prisma.order.findMany({ where, select: { id: true, total: true } });
    if (!orders.length) return { ok: false, reason: "order_not_found" };
    const response = await fetch("https://api.flutterwave.com/v3/transactions/" + transactionId + "/verify", {
        headers: { Authorization: "Bearer " + secret }, cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return { ok: false, reason: "verification_failed" };
    const result = await response.json();
    const tx = result.data;
    const expected = Math.round(orders.reduce((sum,o) => sum + o.total, 0) * 100);
    if (result.status !== "success" || tx?.status !== "successful" ||
        String(tx.id) !== String(transactionId) || tx.tx_ref !== expectedReference || tx.currency !== "NGN" ||
        !Number.isSafeInteger(expected) || expected <= 0 || Math.round(Number(tx.amount) * 100) !== expected ||
        !Number.isFinite(Number(tx.charged_amount)) || Math.round(Number(tx.charged_amount) * 100) < expected) {
        return { ok: false, reason: "payment_mismatch" };
    }
    return prisma.$transaction(async db => {
        // Both the redirect and webhook may arrive. Neither can revive released stock.
        await db.order.updateMany({
            where: { ...where, releasedAt: null, isPaid: false },
            data: { isPaid: true, reservedUntil: null },
        });
        const paid = await db.order.count({ where: { ...where, isPaid: true } });
        if (paid !== orders.length) {
            await db.order.updateMany({
                where: { ...where, releasedAt: { not: null }, reviewTransaction: null },
                data: { reviewTransaction: String(transactionId) },
            });
            return { ok: false, reason: "manual_review" };
        }
        return { ok: true, orderIds: orders.map(o => o.id) };
    });
}
