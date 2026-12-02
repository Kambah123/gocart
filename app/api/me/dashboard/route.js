import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const user = await requireUser();
        const store = await prisma.store.findUnique({ where: { userId: user.id } });
        if (!store) return NextResponse.json({ store: null, totalProducts: 0, totalOrders: 0, totalEarnings: 0, ratings: [] });
        const [totalProducts, orders, ratings] = await Promise.all([
            prisma.product.count({ where: { storeId: store.id } }),
            prisma.order.findMany({ where: { storeId: store.id }, select: { total: true } }),
            prisma.rating.findMany({ where: { product: { storeId: store.id } }, include: { user: { select: { name: true, image: true } }, product: { select: { id: true, name: true, category: true } } }, orderBy: { createdAt: "desc" }, take: 20 }),
        ]);
        return NextResponse.json({ store, totalProducts, totalOrders: orders.length, totalEarnings: orders.reduce((sum, order) => sum + order.total, 0), ratings });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.message.includes("required") ? 401 : 403 });
        return NextResponse.json({ error: "Unable to load dashboard." }, { status: 500 });
    }
}
