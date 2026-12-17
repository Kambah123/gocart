import { releaseExpired } from "@/lib/orders/inventory.mjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthorizationError, requireRole } from "@/lib/auth/authorization";
import { awaitingPayment, canTransition, isOrderStatus, statusLabel, paymentPatchForTransition } from "@/lib/orders/status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
    try {
        await requireRole("ADMIN");
        await releaseExpired(prisma);
        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status");
        const paid = searchParams.get("paid");
        const limit = Math.min(Math.max(Number(searchParams.get("limit") || 100) || 100, 1), 200);

        const where = {
            ...(isOrderStatus(status) ? { status } : {}),
            ...(paid === "true" ? { isPaid: true } : paid === "false" ? { isPaid: false, releasedAt: null } : {}),
        };

        const [orders, totals] = await Promise.all([
            prisma.order.findMany({
                where,
                include: {
                    store: { select: { name: true, username: true } },
                    user: { select: { name: true, email: true } },
                    address: { select: { city: true, state: true } },
                    orderItems: { select: { quantity: true } },
                },
                orderBy: { createdAt: "desc" },
                take: limit,
            }),
            prisma.order.findMany({ where: { releasedAt: null }, select: { total: true, deliveryFee: true, isPaid: true } }),
        ]);

        const paidOrders = totals.filter(order => order.isPaid);
        const summary = {
            orders: totals.length,
            paidOrders: paidOrders.length,
            unpaidOrders: totals.length - paidOrders.length,
            // Vendor money excludes the delivery fee, which belongs to the marketplace.
            paidProductRevenue: paidOrders.reduce((sum, order) => sum + order.total - order.deliveryFee, 0),
            paidDeliveryFees: paidOrders.reduce((sum, order) => sum + order.deliveryFee, 0),
            unpaidValue: totals.filter(order => !order.isPaid).reduce((sum, order) => sum + order.total, 0),
        };

        return NextResponse.json({ orders, summary });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        console.error("Admin orders failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to load orders." }, { status: 500 });
    }
}

export async function PATCH(request) {
    try {
        await requireRole("ADMIN");
        const body = await request.json();
        const orderId = typeof body.orderId === "string" ? body.orderId : "";
        const status = body.status;
        if (!orderId || !isOrderStatus(status)) {
            return NextResponse.json({ error: "A valid order and status are required." }, { status: 400 });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
            select: { id: true, status: true, paymentMethod: true, isPaid: true },
        });
        if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
        if (awaitingPayment(order)) {
            return NextResponse.json({ error: "Wait for payment confirmation before fulfilment." }, { status: 409 });
        }
        if (!canTransition(order.status, status)) {
            return NextResponse.json(
                { error: `An order that is "${statusLabel(order.status)}" cannot move to "${statusLabel(status)}".` },
                { status: 409 },
            );
        }

        const data = { status, ...paymentPatchForTransition(order, status) };
        const updated = await prisma.order.updateMany({ where: { id: order.id, status: order.status, isPaid: order.isPaid }, data });
        if (updated.count !== 1) {
            return NextResponse.json({ error: "This order was updated elsewhere. Refresh and try again." }, { status: 409 });
        }
        return NextResponse.json({ order: { ...order, ...data } });
    } catch (error) {
        if (error instanceof AuthorizationError) return NextResponse.json({ error: error.message }, { status: error.status ?? 403 });
        console.error("Admin order update failed", error instanceof Error ? error.message : "unknown");
        return NextResponse.json({ error: "Unable to update this order." }, { status: 500 });
    }
}
