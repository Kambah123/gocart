import { releaseExpired } from "@/lib/orders/inventory.mjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";
import { getCommissionRatePercent, summarizeCommission } from "@/lib/monetization/commission.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const user = await requireUser();
        const store = await prisma.store.findUnique({ where: { userId: user.id } });
        if (!store) return NextResponse.json({ store: null, totalProducts: 0, totalOrders: 0, paidOrders: 0, unpaidOrders: 0, grossEarnings: 0, commission: 0, totalEarnings: 0, commissionRatePercent: getCommissionRatePercent(), ratings: [] });
        await releaseExpired(prisma);
        const [totalProducts, orders, ratings] = await Promise.all([
            prisma.product.count({ where: { storeId: store.id } }),
            prisma.order.findMany({ where: { storeId: store.id, releasedAt: null }, select: { commissionRate: true, total: true, deliveryFee: true, isPaid: true } }),
            prisma.rating.findMany({ where: { product: { storeId: store.id } }, include: { user: { select: { name: true, image: true } }, product: { select: { id: true, name: true, category: true } } }, orderBy: { createdAt: "desc" }, take: 20 }),
        ]);
        const money = summarizeCommission(orders);
        return NextResponse.json({
            store,
            totalProducts,
            totalOrders: orders.length,
            paidOrders: money.paidOrders,
            unpaidOrders: money.unpaidOrders,
            // totalEarnings is now net of KebbiMart commission and excludes delivery fees.
            grossEarnings: money.grossProductRevenue,
            commission: money.commission,
            totalEarnings: money.vendorNet,
            commissionRatePercent: money.commissionRatePercent,
            ratings,
        });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        return NextResponse.json({ error: "Unable to load dashboard." }, { status: 500 });
    }
}
