import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireRole } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        await requireRole("ADMIN");
        const [products, orders, stores, allOrders] = await Promise.all([
            prisma.product.count(),
            prisma.order.count(),
            prisma.store.count({ where: { isActive: true, status: "approved" } }),
            prisma.order.findMany({ select: { total: true, deliveryFee: true, isPaid: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
        ]);
        const paid = allOrders.filter(order => order.isPaid);
        return NextResponse.json({
            products,
            orders,
            stores,
            paidOrders: paid.length,
            unpaidOrders: allOrders.length - paid.length,
            // Product revenue is money collected for goods; delivery fees are marketplace income.
            revenue: paid.reduce((sum, order) => sum + order.total - order.deliveryFee, 0),
            deliveryFees: paid.reduce((sum, order) => sum + order.deliveryFee, 0),
            unpaidValue: allOrders.filter(order => !order.isPaid).reduce((sum, order) => sum + order.total, 0),
            allOrders,
        });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        return NextResponse.json({ error: "Unable to load admin dashboard." }, { status: 500 });
    }
}
