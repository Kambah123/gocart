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
            prisma.order.findMany({ select: { total: true, createdAt: true }, orderBy: { createdAt: "asc" } }),
        ]);
        return NextResponse.json({ products, orders, stores, revenue: allOrders.reduce((sum, order) => sum + order.total, 0), allOrders });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.message.includes("required") ? 401 : 403 });
        return NextResponse.json({ error: "Unable to load admin dashboard." }, { status: 500 });
    }
}
