import { releaseExpired } from "@/lib/orders/inventory.mjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireRole } from "@/lib/auth/authorization";
import { summarizeCommission } from "@/lib/monetization/commission.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        await requireRole("ADMIN");
        await releaseExpired(prisma);
        const [products, orders, stores, allOrders] = await Promise.all([
            prisma.product.count(),
            prisma.order.count({ where: { releasedAt: null } }),
            prisma.store.count({ where: { isActive: true, status: "approved" } }),
            prisma.order.findMany({ where: { releasedAt: null }, select: { commissionRate: true, total: true, deliveryFee: true, isPaid: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
        ]);
        const money = summarizeCommission(allOrders);
        return NextResponse.json({
            products,
            orders,
            stores,
            ...money,
            // Keep the original field name for older dashboard consumers.
            revenue: money.grossProductRevenue,
            allOrders,
        });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        return NextResponse.json({ error: "Unable to load admin dashboard." }, { status: 500 });
    }
}
